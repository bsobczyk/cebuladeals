from fastapi import FastAPI
from sqlalchemy import text

from app.api.routes.offers import router as offers_router
from app.api.routes.portals import router as portals_router
from app.core.config import settings
from app.db.session import engine

app = FastAPI(title=settings.api_title, version=settings.api_version)
app.include_router(offers_router)
app.include_router(portals_router)


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}
