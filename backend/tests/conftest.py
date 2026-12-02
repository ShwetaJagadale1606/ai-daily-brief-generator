import pytest

from app.agents.brief.nodes import gather
from tests import fakes


@pytest.fixture(autouse=True)
def offline_sources(monkeypatch):
    async def fake_weather(_client, _location):
        return fakes.weather()

    async def fake_news(_client, **_kwargs):
        return fakes.news()

    monkeypatch.setattr(gather, "fetch_weather", fake_weather)
    monkeypatch.setattr(gather, "fetch_news", fake_news)
