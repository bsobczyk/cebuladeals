import asyncio
import logging
from datetime import UTC, datetime

from app import publisher
from app.core.config import settings
from app.models import ScrapedOffer
from app.scrapers import gratka, morizon, nieruchomosci_online, olx, otodom
from app.targets import parse_targets

logger = logging.getLogger(__name__)

SCRAPERS = {
    "olx": olx.scrape,
    "otodom": otodom.scrape,
    "gratka": gratka.scrape,
    "morizon": morizon.scrape,
    "nieruchomosci-online": nieruchomosci_online.scrape,
}


class ScrapeState:
    """Stan ostatniego/bieżącego przebiegu — serwowany przez GET /scrape/status."""

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self.running = False
        self.last_run_at: str | None = None
        self.last_result: dict | None = None

    def as_dict(self) -> dict:
        return {
            "running": self.running,
            "last_run_at": self.last_run_at,
            "last_result": self.last_result,
        }


state = ScrapeState()


async def run_scrape(trigger: str) -> dict | None:
    """Pełny przebieg: wszystkie cele z SCRAPER_TARGETS -> POST /offers."""
    if state.running:
        logger.info("Przebieg (%s) pominięty — poprzedni wciąż trwa", trigger)
        return None

    state.running = True
    started_at = datetime.now(UTC)
    logger.info("Start scrapowania (%s)", trigger)

    targets_summary: list[dict] = []
    offers: list[ScrapedOffer] = []
    try:
        for target in parse_targets(settings.scraper_targets):
            try:
                scraped = await SCRAPERS[target.portal](target)
                offers.extend(scraped)
                targets_summary.append(
                    {"target": target.descriptor, "scraped": len(scraped)}
                )
            except Exception as error:
                logger.exception("Cel '%s' nie powiódł się", target.descriptor)
                targets_summary.append(
                    {"target": target.descriptor, "error": str(error)[:200]}
                )

        publish_result = (
            await publisher.publish(offers) if offers else publisher.PublishResult()
        )

        result = {
            "trigger": trigger,
            "started_at": started_at.isoformat(),
            "duration_s": round(
                (datetime.now(UTC) - started_at).total_seconds(), 1
            ),
            "targets": targets_summary,
            **publish_result.as_dict(),
        }
        state.last_result = result
        logger.info(
            "Koniec scrapowania: dodano %d, pominięto %d, błędy %d",
            publish_result.created,
            publish_result.skipped,
            publish_result.errors,
        )
        return result
    finally:
        state.running = False
        state.last_run_at = started_at.isoformat()


async def safe_run(trigger: str) -> None:
    try:
        await run_scrape(trigger)
    except Exception:
        logger.exception("Przebieg scrapowania (%s) zakończony błędem", trigger)
