from datetime import datetime

from app.agents.brief import build_brief_graph
from app.models.requests import BriefRequest
from tests.fakes import make_llms

REQ = BriefRequest(location="Testville", interests=["AI", "Markets"], tone="casual")


async def run():
    return await build_brief_graph(make_llms().smart).ainvoke({"request": REQ, "now": datetime(2026, 12, 1, 7, 30)})


async def test_brief_runs_gather_rank_write():
    state = await run()
    assert state["brief"].headline == "Outage tops a rainy Monday"
    assert state["brief"].word_count == 200


async def test_rank_drops_unknown_ids_and_always_keeps_the_weather():
    ranking = (await run())["ranking"]
    ids = [item.id for item in ranking.items]
    assert "bogus" not in ids
    assert next(item for item in ranking.items if item.id == "w").include
    assert ranking.lead == "n1"
    assert sum(item.include for item in ranking.items if item.id.startswith("n")) <= 4


async def test_sample_day_is_used_when_the_reader_adds_no_events():
    state = await run()
    assert state["calendar"].simulated and state["calendar"].events
