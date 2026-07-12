import asyncio
import logging
from contextlib import asynccontextmanager

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from fastapi import FastAPI, HTTPException, status

from app.core.config import settings
from app.runner import safe_run, state

logging.basicConfig(
    level=logging.INFO,
    format="%(levelname)-5.5s [%(name)s] %(message)s",
)
logger = logging.getLogger(__name__)


def build_trigger() -> IntervalTrigger | CronTrigger:
    raw = settings.scraper_interval.strip()
    if raw.isdigit():
        return IntervalTrigger(seconds=int(raw) / 1000)
    return CronTrigger.from_crontab(raw)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Wymóg: scraping rusza natychmiast przy starcie aplikacji...
    startup_task = asyncio.create_task(safe_run("startup"))

    # ...a dopiero potem wg harmonogramu z SCRAPER_INTERVAL
    scheduler = AsyncIOScheduler()
    trigger = build_trigger()
    scheduler.add_job(safe_run, trigger, args=["schedule"])
    scheduler.start()
    logger.info("Harmonogram scrapera: %s", trigger)

    yield

    scheduler.shutdown(wait=False)
    startup_task.cancel()


app = FastAPI(
    title="CebulaDeals — Scraper Service", version="0.1.0", lifespan=lifespan
)


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/scrape/status", tags=["scrape"])
async def scrape_status() -> dict:
    return state.as_dict()


@app.post("/scrape/run", status_code=status.HTTP_202_ACCEPTED, tags=["scrape"])
async def scrape_run() -> dict[str, str]:
    if state.running:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail="Scrapowanie już trwa"
        )
    asyncio.create_task(safe_run("manual"))
    return {"status": "started"}
