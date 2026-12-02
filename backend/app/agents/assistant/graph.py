from datetime import datetime
from zoneinfo import ZoneInfo

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import SystemMessage
from langgraph.graph import START, MessagesState, StateGraph
from langgraph.prebuilt import ToolNode, tools_condition

from app.agents.assistant.prompts import ASSISTANT_SYSTEM
from app.agents.assistant.tools import make_tools
from app.models.brief import BriefSnapshot


def system_prompt(snap: BriefSnapshot) -> str:
    req = snap.request
    now = datetime.now(ZoneInfo(req.timezone))
    return ASSISTANT_SYSTEM.format(
        reader=req.name or "the reader",
        date=now.strftime("%A, %B %-d"),
        now=now.strftime("%H:%M"),
        location=snap.weather.location,
        tone=req.tone,
    )


def build_assistant_graph(llm: BaseChatModel, snap: BriefSnapshot):
    tools = make_tools(snap)
    model = llm.bind_tools(tools)
    prompt = SystemMessage(system_prompt(snap))

    async def assistant(state: MessagesState) -> dict:
        return {"messages": [await model.ainvoke([prompt, *state["messages"]])]}

    g = StateGraph(MessagesState)
    g.add_node("assistant", assistant)
    g.add_node("tools", ToolNode(tools))
    g.add_edge(START, "assistant")
    g.add_conditional_edges("assistant", tools_condition)
    g.add_edge("tools", "assistant")
    return g.compile()
