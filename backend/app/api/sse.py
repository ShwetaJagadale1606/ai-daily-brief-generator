import json
from collections.abc import AsyncIterator
from typing import Any

from fastapi.responses import StreamingResponse
from pydantic_core import to_jsonable_python


def sse(event: str, data: Any) -> str:
    return f"event: {event}\ndata: {json.dumps(to_jsonable_python(data), ensure_ascii=False)}\n\n"


def streaming_response(gen: AsyncIterator[str]) -> StreamingResponse:
    return StreamingResponse(
        gen,
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )


def friendly_error(exc: Exception) -> dict[str, str]:
    name, text = type(exc).__name__, str(exc)
    if name == "ValueError":
        return {"code": "bad_input", "message": text}
    if name == "AuthenticationError":
        return {"code": "auth", "message": "Groq rejected the API key. Check GROQ_API_KEY in backend/.env."}
    if name == "RateLimitError":
        return {"code": "rate_limited", "message": "Groq's rate limit was hit. Give it a few seconds and try again."}
    if name in {"APIConnectionError", "APITimeoutError", "ConnectError"}:
        return {"code": "llm_unreachable", "message": "Couldn't reach Groq. Check your internet connection."}
    if name == "NotFoundError" or "model_not_found" in text or "decommissioned" in text:
        return {"code": "model_unavailable", "message": f"The configured Groq model isn't available: {text[:160]}"}
    return {"code": "generation_failed", "message": f"Something went wrong while writing the brief: {text[:200]}"}


NOT_CONFIGURED = {
    "code": "llm_not_configured",
    "message": "Add your Groq API key to backend/.env (GROQ_API_KEY=...) and restart the API.",
}
