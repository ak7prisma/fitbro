from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.config import get_settings
from app.routers.health import router as health_router
from app.routers.infer import router as infer_router
from app.state import init_detector


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if settings.resolved_model_path.exists():
        init_detector(settings)
    yield


settings = get_settings()
app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)
app.include_router(health_router)
app.include_router(infer_router)
