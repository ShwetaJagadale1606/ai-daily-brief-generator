import logging
import time
from collections.abc import AsyncIterator
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.agents.brief import STEPS, build_brief_graph
from app.agents.llm import LLMs
from app.api.dependencies import optional_llms
from app.api.sse import NOT_CONFIGURED, friendly_error, sse, streaming_response
from app.models.brief import BriefSnapshot
from app.models.requests import BriefRequest

log = logging.getLogger("daybreak")
router = APIRouter()


@router.post("/brief/stream")
async def brief_stream(req: BriefRequest, llms: LLMs | None = Depends(optional_llms)) -> StreamingResponse:
    async def run() -> AsyncIterator[str]:
        if llms is None:
            yield sse("error", NOT_CONFIGURED)
            return
        graph = build_brief_graph(llms.smart)
        state = {"request": req, "now": datetime.now(ZoneInfo(req.timezone))}
        yield sse("start", {"steps": STEPS})
        step, started = STEPS[0], time.perf_counter()
        yield sse("step", {"node": step, "status": "running"})
        try:
            async for mode, chunk in graph.astream(state, stream_mode=["messages", "updates"]):
                if mode == "messages":
                    message, meta = chunk
                    if meta["langgraph_node"] == "write" and message.text:
                        yield sse("token", {"text": message.text})
                    continue
                for node, output in chunk.items():
                    state.update(output)
                    yield sse("step", {"node": node, "status": "done", "ms": elapsed(started)})
                    for name, value in output.items():
                        yield sse(name, value)
                    if node != STEPS[-1]:
                        step, started = STEPS[STEPS.index(node) + 1], time.perf_counter()
                        yield sse("step", {"node": step, "status": "running"})
        except Exception as exc:
            log.exception("brief generation failed")
            yield sse("step", {"node": step, "status": "error", "ms": elapsed(started)})
            yield sse("error", friendly_error(exc))
            return
        yield sse("done", {"snapshot": BriefSnapshot(**state)})

    return streaming_response(run())


def elapsed(started: float) -> int:
    return int((time.perf_counter() - started) * 1000)
