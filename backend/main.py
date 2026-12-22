from fastapi import FastAPI

from app.config import settings
from app.routes import chat, health, metrics

app = FastAPI(title=settings.app_title)
app.include_router(health.router)
app.include_router(metrics.router)
app.include_router(chat.router)
