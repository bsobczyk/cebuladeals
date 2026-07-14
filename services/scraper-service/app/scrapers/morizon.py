import re

from app.models import ScrapedOffer
from app.scrapers import schema_org
from app.targets import ScrapeTarget

# Slug oferty kończy się identyfikatorem, np. ...-54m2-mzn2047776648
OFFER_ID_RE = re.compile(r"-mzn(\d+)")


async def scrape(target: ScrapeTarget) -> list[ScrapedOffer]:
    return await schema_org.scrape_platform(target, "Morizon", OFFER_ID_RE)
