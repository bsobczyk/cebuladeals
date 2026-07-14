import re

from app.models import ScrapedOffer
from app.scrapers import schema_org
from app.targets import ScrapeTarget

# Zwykłe ogłoszenia mają /ob/<id>, wpisy inwestycyjne /oi/<id>
OFFER_ID_RE = re.compile(r"/o[bi]/(\d+)")


async def scrape(target: ScrapeTarget) -> list[ScrapedOffer]:
    return await schema_org.scrape_platform(target, "Gratka", OFFER_ID_RE)
