from fastapi import APIRouter

from app.api.routes import items, login, private, settings, tokens, users, utils
from app.core.config import settings as app_settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(items.router)
api_router.include_router(settings.router)
api_router.include_router(tokens.router)


if app_settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
