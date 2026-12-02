from dataclasses import dataclass
from functools import lru_cache

from langchain_groq import ChatGroq

from app.config import get_settings

SMART_MODEL = "openai/gpt-oss-120b"
FAST_MODEL = "openai/gpt-oss-20b"


@dataclass(frozen=True)
class LLMs:
    smart: ChatGroq
    fast: ChatGroq


class LLMNotConfigured(RuntimeError):
    pass


@lru_cache
def get_llms() -> LLMs:
    key = get_settings().groq_api_key.strip()
    if not key:
        raise LLMNotConfigured("GROQ_API_KEY is not set. Add it to backend/.env and restart the API.")
    return LLMs(
        smart=ChatGroq(model=SMART_MODEL, api_key=key, temperature=0.3, reasoning_effort="low", max_tokens=2500),
        fast=ChatGroq(model=FAST_MODEL, api_key=key, temperature=0.2, reasoning_effort="low", max_tokens=900),
    )
