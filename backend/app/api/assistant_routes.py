import logging
from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage

from app.agents.assistant.graph import build_assistant_graph
from app.agents.llm import LLMs
from app.api.dependencies import optional_llms
from app.api.sse import NOT_CONFIGURED, friendly_error, sse, streaming_response
from app.models.brief import AskRequest

log = logging.getLogger("daybreak")
router = APIRouter()


@router.post("/ask/stream")
async def ask_stream(body: AskRequest, llms: LLMs | None = Depends(optional_llms)) -> StreamingResponse:
    async def run() -> AsyncIterator[str]:
        if llms is None:
            yield sse("error", NOT_CONFIGURED)
            return
        graph = build_assistant_graph(llms.fast, body.snapshot)
        history = [HumanMessage(t.content) if t.role == "user" else AIMessage(t.content) for t in body.history]
        answer = ""
        try:
            async for mode, chunk in graph.astream(
                {"messages": [*history, HumanMessage(body.question)]},
                {"recursion_limit": 10},
                stream_mode=["messages", "updates"],
            ):
                if mode == "messages":
                    msg, meta = chunk
                    if meta.get("langgraph_node") == "assistant" and isinstance(msg, AIMessageChunk) and not msg.tool_call_chunks and msg.text:
                        yield sse("token", {"text": msg.text})
                    continue
                for node, update in chunk.items():
                    if node == "assistant":
                        reply = update["messages"][-1]
                        answer = reply.text
                        for call in reply.tool_calls:
                            yield sse("tool", {"id": call["id"], "name": call["name"], "status": "running"})
                    elif node == "tools":
                        for tm in update["messages"]:
                            yield sse("tool", {"id": tm.tool_call_id, "name": tm.name, "status": "done"})
        except Exception as exc:
            log.exception("ask failed")
            yield sse("error", friendly_error(exc))
            return
        yield sse("answer", {"text": answer.strip()})

    return streaming_response(run())
