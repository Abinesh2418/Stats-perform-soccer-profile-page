"""
V1 API router — aggregates all v1 route modules.
Mounted at /api/v1 in main.py.
"""

from fastapi import APIRouter

from app.api.v1.routes import player, process, football

api_router = APIRouter()

# Include sub-routers with descriptive tags for OpenAPI docs
api_router.include_router(player.router, tags=["Players"])
api_router.include_router(process.router, tags=["Processing"])
api_router.include_router(football.router, tags=["Football API"])
