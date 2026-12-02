import re
import uuid
from datetime import UTC, datetime

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import HumanMessage, SystemMessage

from app.agents.brief.prompts import TONES, WRITE_SYSTEM
from app.agents.brief.state import BriefState
from app.models.brief import BriefResult

HEADLINE = re.compile(r"^\s*HEADLINE:\s*(.+?)\s*$", re.M)


def material(state: BriefState) -> str:
    ranking, w = state["ranking"], state["weather"]
    news = {n.id: n for n in state["news"]}
    events = {e.id: e for e in state["calendar"].events}
    out = [f"Lead with [{ranking.lead}]: {ranking.lead_reason}", ""]
    for item in ranking.items:
        if not item.include:
            continue
        head = f"[{item.id}] {item.priority} · why: {item.reason}"
        if item.id == "w":
            hours = ", ".join(f"{h.time} {h.temp:.0f}°C {h.precip_prob}%" for h in w.hourly[:12:2])
            out.append(
                f"{head}\n  WEATHER {w.location}: {w.condition}, {w.temp:.0f}°C (feels {w.feels_like:.0f}°C), "
                f"high {w.high:.0f}°C, low {w.low:.0f}°C, UV max {w.uv_max:.0f}, sunset {w.sunset}. "
                f"Alerts: {'; '.join(w.alerts) or 'none'}. Hourly: {hours}."
            )
        elif e := events.get(item.id):
            where = f" at {e.location}" if e.location else ""
            notes = f" Notes: {'; '.join(e.notes)}." if e.notes else ""
            out.append(f"{head}\n  EVENT {e.start}–{e.end} {e.title}{where} ({e.kind}); flags: {', '.join(e.flags) or 'none'}.{notes}")
        elif n := news.get(item.id):
            summary = f" Summary: {n.summary}" if n.summary else ""
            out.append(f"{head}\n  NEWS ({n.source}) {n.title}.{summary}")
    return "\n".join(out)


def split_headline(draft: str) -> tuple[str, str]:
    m = HEADLINE.search(draft)
    if not m:
        return "", draft.strip()
    return m.group(1).strip().strip('"').rstrip("."), (draft[: m.start()] + draft[m.end() :]).strip()


async def write(state: BriefState, llm: BaseChatModel) -> BriefState:
    req, now = state["request"], state["now"]
    rules = WRITE_SYSTEM.format(
        reader=req.name or "the reader",
        date=now.strftime("%A, %B %-d"),
        tone_guide=TONES[req.tone],
        bullets_rule="" if req.tone == "executive" else ", no bullet points",
    )
    reply = await llm.ainvoke([SystemMessage(rules), HumanMessage(material(state))])
    headline, body = split_headline(reply.text)
    brief = BriefResult(
        brief_id=uuid.uuid4().hex[:12],
        headline=headline or f"Your {now.strftime('%A')} brief",
        body=body,
        word_count=len(re.findall(r"\b[\w'’-]+\b", body)),
        tone=req.tone,
        generated_at=datetime.now(UTC),
    )
    return {"brief": brief}
