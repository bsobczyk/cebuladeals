import re

from app.models import ScrapedOffer
from app.scrapers import schema_org
from app.targets import ScrapeTarget

# URL oferty kończy się identyfikatorem, np. .../26718257.html
OFFER_ID_RE = re.compile(r"/(\d+)\.html")


async def scrape(target: ScrapeTarget) -> list[ScrapedOffer]:
    return await schema_org.scrape_platform(
        target, "Nieruchomosci-online", OFFER_ID_RE
    )
