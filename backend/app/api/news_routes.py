from fastapi import APIRouter, Depends, HTTPException

from app.agents.llm import LLMs
from app.agents.story_summary import summarize_story
from app.api.dependencies import optional_llms
from app.api.sse import NOT_CONFIGURED, friendly_error
from app.models.requests import StorySummaryRequest
from app.sources.article_text import fetch_article_text
from app.sources.http_client import get_http

router = APIRouter()


@router.post("/news/summary")
async def story_summary(body: StorySummaryRequest, llms: LLMs | None = Depends(optional_llms)) -> dict[str, str]:
    if llms is None:
        raise HTTPException(503, NOT_CONFIGURED)
    text = await fetch_article_text(get_http(), body.url) or body.teaser or ""
    try:
        return await summarize_story(llms.fast, title=body.title, source=body.source, text=text, interests=body.interests)
    except Exception as exc:
        raise HTTPException(502, friendly_error(exc)) from exc
