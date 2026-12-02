from langchain_core.language_models import BaseChatModel
from langchain_core.messages import HumanMessage, SystemMessage

from app.agents.brief.prompts import RANK_SYSTEM
from app.agents.brief.state import BriefState
from app.models.brief import RankedItem, Ranking

MAX_NEWS_IN_BRIEF = 4
STORIES_TO_RANK = 14


def candidates(state: BriefState) -> dict[str, str]:
    w = state["weather"]
    lines = {
        "w": f"WEATHER {w.location}: now {w.temp:.0f}°C {w.condition.lower()}; high {w.high:.0f}°C low {w.low:.0f}°C; "
        f"rain chance up to {w.precip_prob_max}%; alerts: {'; '.join(w.alerts) or 'none'}"
    }
    for e in state["calendar"].events:
        notes = f"; {'; '.join(e.notes)}" if e.notes else ""
        lines[e.id] = f"EVENT {e.start}–{e.end} {e.title} ({e.kind}) flags: {', '.join(e.flags) or 'none'}{notes}"
    for n in state["news"][:STORIES_TO_RANK]:
        age = f"{n.age_hours:.0f}h ago" if n.age_hours is not None else "time unknown"
        lines[n.id] = f"NEWS ({n.topic} · {n.source} · {age} · {', '.join(n.signals) or 'no signals'}) {n.title}"
    return lines


def check(ranking: Ranking, ids: set[str]) -> Ranking:
    items: list[RankedItem] = []
    news_in_brief = 0
    for item in ranking.items:
        if item.id not in ids or any(seen.id == item.id for seen in items):
            continue
        if item.id.startswith("n") and item.include:
            news_in_brief += 1
            item.include = news_in_brief <= MAX_NEWS_IN_BRIEF
        if item.id == "w":
            item.include = True
        items.append(item)
    if not any(item.id == "w" for item in items):
        items.append(RankedItem(id="w", priority="normal", include=True, reason="Sets what to wear and carry today."))
    lead = ranking.lead if ranking.lead in ids else items[0].id
    return Ranking(lead=lead, lead_reason=ranking.lead_reason, items=items)


async def rank(state: BriefState, llm: BaseChatModel) -> BriefState:
    req = state["request"]
    rules = RANK_SYSTEM.format(
        reader=req.name or "The reader",
        location=req.location,
        now=state["now"].strftime("%A %H:%M"),
        interests=", ".join(req.interests) or "general news",
        max_news=MAX_NEWS_IN_BRIEF,
    )
    lines = candidates(state)
    listing = "\n".join(f"[{item_id}] {line}" for item_id, line in lines.items())
    ranker = llm.with_structured_output(Ranking, method="json_schema", strict=True)
    ranking = await ranker.ainvoke([SystemMessage(rules), HumanMessage(f"Candidates:\n{listing}")])
    return {"ranking": check(ranking, set(lines))}
