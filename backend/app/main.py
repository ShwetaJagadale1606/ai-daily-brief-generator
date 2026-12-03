import json
import logging
import os
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from langchain_core.messages import AIMessage, ToolMessage
from langgraph.graph.state import CompiledStateGraph
from pydantic_core import to_jsonable_python

from app import sources
from app.agents import ask_agent, brief_agent, summary_agent
from app.models import (
    AskRequest,
    BriefRequest,
    Profile,
    SpeechRequest,
    StoryRequest,
    StorySummary,
)
from app.prompts import ABOUT_ME, BRIEF_REQUEST, SUMMARY_REQUEST, TONES
from app.speech import synthesize

log = logging.getLogger("daybreak")


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await sources.http.aclose()


app = FastAPI(title="Daybreak API", lifespan=lifespan)


def brief_request(profile: Profile) -> str:
    return BRIEF_REQUEST.format(
        name=profile.name,
        city=profile.location,
        interests=", ".join(profile.interests) or "general news",
        feeds=", ".join(profile.feeds) or "none",
        time=datetime.now(ZoneInfo(profile.timezone)).strftime("%A %d %B %Y, %H:%M"),
        voice=TONES[profile.tone],
    )


def sse(event: str, data: object) -> str:
    return f"event: {event}\ndata: {json.dumps(to_jsonable_python(data), ensure_ascii=False)}\n\n"


def friendly(exc: Exception) -> str:
    kind, text = type(exc).__name__, str(exc)
    if kind == "ValueError":
        return text
    if kind == "AuthenticationError":
        return "Groq rejected the API key. Check GROQ_API_KEY in backend/.env and restart the API."
    if kind == "RateLimitError":
        limit = "daily" if "per day" in text else "per-minute"
        wait = re.search(r"try again in ([\dhm]+[\d.]*s)", text)
        return f"Groq's {limit} token limit is used up. Try again in {re.sub(r'[.]\d+s', 's', wait[1])}." if wait else f"Groq's {limit} token limit is used up. Try again shortly."
    if kind in {"APIConnectionError", "ConnectError", "ConnectTimeout", "ReadTimeout"}:
        return "Couldn't reach Groq or a data source. Check the internet connection."
    return f"Something went wrong: {text[:200]}"


async def run_turn(agent: CompiledStateGraph, message: str, session_id: str) -> AsyncIterator[str]:
    config = {"configurable": {"thread_id": session_id}, "recursion_limit": 12}
    try:
        async for update in agent.astream({"messages": [{"role": "user", "content": message}]}, config, stream_mode="updates"):
            for node, data in update.items():
                for msg in data.get("messages", []):
                    if isinstance(msg, AIMessage):
                        for call in msg.tool_calls:
                            yield sse("tool", {"id": call["id"], "name": call["name"], "status": "running"})
                        if not msg.tool_calls and node == "model":
                            yield sse("answer", {"text": msg.text})
                    elif isinstance(msg, ToolMessage):
                        yield sse("tool", {"id": msg.tool_call_id, "name": msg.name, "status": "done"})
                        if msg.artifact is not None:
                            yield sse(msg.name, msg.artifact)
                if data.get("structured_response"):
                    yield sse("brief", data["structured_response"])
    except Exception as exc:
        log.exception("agent turn failed")
        yield sse("error", {"message": friendly(exc)})


def event_stream(events: AsyncIterator[str]) -> StreamingResponse:
    return StreamingResponse(events, media_type="text/event-stream", headers={"Cache-Control": "no-cache"})


@app.get("/api/health")
def health() -> dict[str, bool]:
    return {"llm": bool(os.getenv("GROQ_API_KEY")), "voice": bool(os.getenv("SARVAM_API_KEY"))}


@app.get("/api/geocode")
async def geocode(q: str = Query(min_length=2, max_length=80)) -> list[dict]:
    return await sources.geocode(q)


@app.post("/api/brief")
async def brief(body: BriefRequest) -> StreamingResponse:
    return event_stream(run_turn(brief_agent, brief_request(body.profile), body.session_id))


@app.post("/api/ask")
async def ask(body: AskRequest) -> StreamingResponse:
    state = await ask_agent.aget_state({"configurable": {"thread_id": body.session_id}})
    question = body.question
    if not state.values.get("messages"):
        p = body.profile
        question = ABOUT_ME.format(name=p.name, city=p.location, interests=", ".join(p.interests) or "general news", feeds=", ".join(p.feeds) or "none", question=question)
    return event_stream(run_turn(ask_agent, question, body.session_id))


@app.post("/api/summary")
async def summary(body: StoryRequest) -> StorySummary:
    message = SUMMARY_REQUEST.format(
        interests=", ".join(body.interests) or "general news",
        title=body.title,
        source=body.source,
        teaser=body.teaser or "none",
        url=body.url,
    )
    try:
        result = await summary_agent.ainvoke({"messages": [{"role": "user", "content": message}]})
    except Exception as exc:
        log.exception("summary failed")
        raise HTTPException(502, friendly(exc)) from exc
    return result["structured_response"]


@app.post("/api/tts")
async def tts(body: SpeechRequest) -> Response:
    try:
        return Response(await synthesize(body.text, body.tone), media_type="audio/mpeg")
    except Exception as exc:
        raise HTTPException(502, "Sarvam couldn't read this out. Check SARVAM_API_KEY in backend/.env.") from exc
