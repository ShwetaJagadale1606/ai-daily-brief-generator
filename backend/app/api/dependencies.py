from app.agents.llm import LLMNotConfigured, LLMs, get_llms


def optional_llms() -> LLMs | None:
    try:
        return get_llms()
    except LLMNotConfigured:
        return None
