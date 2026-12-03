import json
import logging
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from langgraph.graph.state import CompiledStateGraph
from pydantic_core import to_jsonable_python

from app import sources
from app.agents import ask_agent, brief_agent, summarize
from app.config import settings
from app.models import (
    AskRequest,
    BriefRequest,
    Profile,
    SpeechRequest,
    StoryRequest,
    StorySummary,
)
from app.speech import synthesize

log = logging.getLogger("daybreak")


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await sources.http.aclose()


app = FastAPI(title="Daybreak API", lifespan=lifespan)


def sse(event: str, data: object) -> str:
    return f"event: {event}\ndata: {json.dumps(to_jsonable_python(data), ensure_ascii=False)}\n\n"


def friendly(exc: Exception) -> str:
    kind, text = type(exc).__name__, str(exc)
    if kind == "ValueError":
        return text
    if kind in {"GroqError", "AuthenticationError"}:
        return "Groq needs a valid API key. Set GROQ_API_KEY in backend/.env and restart the API."
    if kind == "RateLimitError":
        return "Groq's rate limit was hit. Wait a few seconds and try again."
    if kind in {"APIConnectionError", "ConnectError", "ConnectTimeout", "ReadTimeout"}:
        return "Couldn't reach Groq or a data source. Check the internet connection."
    return f"Something went wrong: {text[:200]}"


async def run_turn(make_agent: Callable[[Profile], CompiledStateGraph], body: BriefRequest, message: str) -> AsyncIterator[str]:
    config = {"configurable": {"thread_id": body.session_id}, "recursion_limit": 12}
    try:
        agent = make_agent(body.profile)
        async for update in agent.astream({"messages": [HumanMessage(message)]}, config, stream_mode="updates"):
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
    return {"llm": bool(settings.groq_api_key), "voice": bool(settings.sarvam_api_key)}


@app.get("/api/geocode")
async def geocode(q: str = Query(min_length=2, max_length=80)) -> list[dict]:
    return await sources.geocode(q)


@app.post("/api/brief")
async def brief(body: BriefRequest) -> StreamingResponse:
    return event_stream(run_turn(brief_agent, body, "Write my brief for today. Check the weather, the news and the holiday calendar first."))


@app.post("/api/ask")
async def ask(body: AskRequest) -> StreamingResponse:
    return event_stream(run_turn(ask_agent, body, body.question))


@app.post("/api/summary")
async def summary(body: StoryRequest) -> StorySummary:
    try:
        return await summarize(body)
    except Exception as exc:
        log.exception("summary failed")
        raise HTTPException(502, friendly(exc)) from exc


@app.post("/api/tts")
async def tts(body: SpeechRequest) -> Response:
    try:
        return Response(await synthesize(body.text, body.tone), media_type="audio/mpeg")
    except Exception as exc:
        raise HTTPException(502, "Sarvam couldn't read this out. Check SARVAM_API_KEY in backend/.env.") from exc
