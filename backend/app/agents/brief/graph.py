from functools import partial

from langchain_core.language_models import BaseChatModel
from langgraph.graph import END, START, StateGraph

from app.agents.brief.nodes.gather import gather
from app.agents.brief.nodes.rank import rank
from app.agents.brief.nodes.write import write
from app.agents.brief.state import BriefState

STEPS = ["gather", "rank", "write"]


def build_brief_graph(llm: BaseChatModel):
    g = StateGraph(BriefState)
    g.add_node("gather", gather)
    g.add_node("rank", partial(rank, llm=llm))
    g.add_node("write", partial(write, llm=llm))
    g.add_edge(START, "gather")
    g.add_edge("gather", "rank")
    g.add_edge("rank", "write")
    g.add_edge("write", END)
    return g.compile()
