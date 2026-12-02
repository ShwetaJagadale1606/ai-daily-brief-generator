import re
from collections.abc import Iterator
from typing import Any

from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.runnables import RunnableLambda

from app.agents.llm import LLMs
from app.models.brief import RankedItem, Ranking
from app.models.sources import NewsItem, WeatherHour, WeatherReport


def weather() -> WeatherReport:
    hourly = [WeatherHour(time=f"{h:02d}:00", temp=12, precip_prob=70 if 17 <= h <= 19 else 10, code=61, label="Rain") for h in range(8, 22)]
    return WeatherReport(
        location="Testville", timezone="UTC", temp=12, feels_like=10, high=15, low=8,
        condition="Overcast", code=3, wind=12, precip_prob_max=70, uv_max=2, sunrise="07:10",
        sunset="16:50", hourly=hourly, alerts=["Rain likely 17:00–20:00 (peak 70%)"], rain_windows=[("17:00", "20:00", 70)],
    )


def news() -> list[NewsItem]:
    titles = ["Breaking: payments outage across the region", "Central bank holds rates", "New open AI model tops coding test", "Gadgets to buy"]
    return [NewsItem(id=f"n{i + 1}", title=t, source="Wire", url=f"https://news.example/{i}", topic="AI", age_hours=i + 1) for i, t in enumerate(titles)]


def draft(headline: str, n_words: int = 200) -> str:
    return f"HEADLINE: {headline}\n\nOutage first. {' '.join(['word'] * (n_words - 2))}"


class FakeRanker(GenericFakeChatModel):
    def with_structured_output(self, schema: Any, **kwargs: Any):
        def rank(messages: list) -> Ranking:
            ids = re.findall(r"^\[(\w+)\]", messages[-1].content, re.M)
            items = [RankedItem(id="bogus", priority="high", include=True, reason="Made up.")]
            for item_id in ids:
                if item_id == "n1":
                    items.append(RankedItem(id=item_id, priority="breaking", include=True, reason="Outage hits payments."))
                elif item_id != "w":
                    items.append(RankedItem(id=item_id, priority="normal", include=item_id.startswith("n"), reason="Context."))
            return Ranking(lead="n1", lead_reason="Breaking outage.", items=items)

        return RunnableLambda(rank)


class FakeToolModel(GenericFakeChatModel):
    def bind_tools(self, tools: Any, **kwargs: Any):
        return self


def make_llms(brief: str = "", answers: list[AIMessage] | None = None) -> LLMs:
    def it(items: list) -> Iterator:
        return iter(items)

    smart = FakeRanker(messages=it([AIMessage(brief or draft("Outage tops a rainy Monday"))]))
    return LLMs(smart=smart, fast=FakeToolModel(messages=it(answers or [AIMessage("Fine.")]), disable_streaming=True))
