from langchain.agents import create_agent
from langchain.agents.middleware import ModelRetryMiddleware
from langgraph.checkpoint.memory import InMemorySaver

from app.llm import chat_model, writer_model
from app.prompts import ASK_PROMPT, BRIEF_PROMPT, SUMMARY_PROMPT
from app.tools import (
    get_holidays,
    get_news,
    get_weather,
    read_article,
    search_news,
    write_brief,
    write_summary,
)

memory = InMemorySaver()
retry = ModelRetryMiddleware(max_retries=2, on_failure="error")
tools = [get_weather, get_news, search_news, get_holidays]

brief_agent = create_agent(
    model=writer_model,
    tools=[*tools, write_brief],
    system_prompt=BRIEF_PROMPT,
    middleware=[retry],
    checkpointer=memory,
)

ask_agent = create_agent(
    model=chat_model,
    tools=tools,
    system_prompt=ASK_PROMPT,
    middleware=[retry],
    checkpointer=memory,
)

summary_agent = create_agent(
    model=chat_model,
    tools=[read_article, write_summary],
    system_prompt=SUMMARY_PROMPT,
    middleware=[retry],
)
