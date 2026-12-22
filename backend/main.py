from fastapi import FastAPI

from app.config import settings
from app.routes import health

app = FastAPI(title=settings.app_title)
app.include_router(health.router)
