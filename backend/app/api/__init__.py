from fastapi import APIRouter

from app.api import assistant_routes, brief_routes, info_routes, news_routes, speech_routes

api_router = APIRouter(prefix="/api")
for module in (info_routes, brief_routes, assistant_routes, news_routes, speech_routes):
    api_router.include_router(module.router)
