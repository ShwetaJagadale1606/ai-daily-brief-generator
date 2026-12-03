from langchain.agents import create_agent
from langchain.agents.middleware import ModelRetryMiddleware
from langchain.agents.structured_output import ToolStrategy
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer

from app.llm import chat_model, writer_model
from app.models import Brief, StorySummary
from app.prompts import ASK_PROMPT, BRIEF_PROMPT, SUMMARY_PROMPT
from app.tools import get_holidays, get_news, get_weather, read_article, search_news

memory = InMemorySaver(serde=JsonPlusSerializer(allowed_msgpack_modules=[Brief]))
retry = ModelRetryMiddleware(max_retries=2, on_failure="error")
tools = [get_weather, get_news, search_news, get_holidays]

brief_agent = create_agent(
    model=writer_model,
    tools=tools,
    system_prompt=BRIEF_PROMPT,
    response_format=ToolStrategy(Brief),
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
    tools=[read_article],
    system_prompt=SUMMARY_PROMPT,
    response_format=ToolStrategy(StorySummary),
    middleware=[retry],
)
