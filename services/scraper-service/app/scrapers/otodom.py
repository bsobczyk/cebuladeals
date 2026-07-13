import json
import logging
import re
from datetime import datetime
from decimal import Decimal, InvalidOperation

from app.districts import find_district
from app.models import ScrapedOffer
from app.scrapers.http import fetch_html
from app.targets import ScrapeTarget

logger = logging.getLogger(__name__)

NEXT_DATA_RE = re.compile(
    r'<script id="__NEXT_DATA__" type="application/json"[^>]*>(.*?)</script>',
    re.DOTALL,
)

ROOMS_MAP = {
    "ONE": 1, "TWO": 2, "THREE": 3, "FOUR": 4, "FIVE": 5,
    "SIX": 6, "SEVEN": 7, "EIGHT": 8, "NINE": 9, "TEN": 10, "MORE": 11,
}

FLOOR_MAP = {
    "CELLAR": -1, "GROUND": 0, "FIRST": 1, "SECOND": 2, "THIRD": 3,
    "FOURTH": 4, "FIFTH": 5, "SIXTH": 6, "SEVENTH": 7, "EIGHTH": 8,
    "NINTH": 9, "TENTH": 10, "ABOVE_TENTH": 11,
}


def _decimal(value: object) -> Decimal | None:
    if value is None:
        return None
    try:
        return round(Decimal(str(value)), 2)
    except InvalidOperation:
        return None


def _money(field: dict | None) -> Decimal | None:
    return _decimal((field or {}).get("value"))


def _parse_published_at(item: dict) -> datetime | None:
    # createdAtFirst: "2026-07-13T11:25:04Z"; dateCreated: "2026-07-13 12:47:59"
    for raw in (item.get("createdAtFirst"), item.get("dateCreated")):
        if not raw:
            continue
        try:
            return datetime.fromisoformat(str(raw).replace(" ", "T"))
        except ValueError:
            continue
    return None


def _image_urls(item: dict) -> list[str]:
    urls = []
    for image in item.get("images") or []:
        url = image.get("large") or image.get("medium")
        if url:
            urls.append(url)
    return urls


def parse_items(html: str, target: ScrapeTarget) -> list[ScrapedOffer]:
    match = NEXT_DATA_RE.search(html)
    if not match:
        raise ValueError("Brak __NEXT_DATA__ w odpowiedzi Otodom")

    data = json.loads(match.group(1))
    items = (
        data.get("props", {})
        .get("pageProps", {})
        .get("data", {})
        .get("searchAds", {})
        .get("items", [])
    )

    offers: list[ScrapedOffer] = []
    for item in items:
        # Wpisy INVESTMENT to całe inwestycje deweloperskie (bez ceny/metrażu),
        # nie pojedyncze ogłoszenia — pomijamy.
        if item.get("estate") == "INVESTMENT":
            continue
        try:
            offers.append(_item_to_offer(item))
        except Exception:
            logger.exception("Otodom: pominięto ogłoszenie id=%s", item.get("id"))
    return offers


def _district(item: dict) -> str | None:
    location = item.get("location") or {}
    # reverseGeocoding portalu ma pełną hierarchię lokalizacji z dzielnicą
    for loc in (location.get("reverseGeocoding") or {}).get("locations") or []:
        if loc.get("locationLevel") == "district" and loc.get("name"):
            return loc["name"]
    address = location.get("address") or {}
    return (address.get("district") or {}).get("name")


def _item_to_offer(item: dict) -> ScrapedOffer:
    address = (item.get("location") or {}).get("address") or {}
    images = _image_urls(item)
    rooms_raw = item.get("roomsNumber")
    floor_raw = item.get("floorNumber")

    return ScrapedOffer(
        portal_name="Otodom",
        external_id=str(item["id"]),
        title=item["title"][:255],
        url=f"https://www.otodom.pl/pl/oferta/{item['slug']}",
        thumbnail_url=images[0] if images else None,
        images=images,
        published_at=_parse_published_at(item),
        city=(address.get("city") or {}).get("name"),
        district=_district(item),
        price=_money(item.get("totalPrice")),
        price_per_m2=_money(item.get("pricePerSquareMeter")),
        area_m2=_decimal(item.get("areaInSquareMeters")),
        rooms_count=ROOMS_MAP.get(rooms_raw) if rooms_raw else None,
        floor=FLOOR_MAP.get(floor_raw) if floor_raw else None,
        market_type=None,  # lista wyników nie podaje rynku wprost
        advertiser_type="prywatny" if item.get("isPrivateOwner") else "firmowy",
        description=item.get("shortDescription") or None,
    )


async def scrape(target: ScrapeTarget) -> list[ScrapedOffer]:
    html = await fetch_html(target.url)
    offers = parse_items(html, target)
    for offer in offers:
        if not offer.district:
            # ulica z adresu bywa jedyną wskazówką (np. nazwa osiedla w tytule)
            offer.district = find_district(target.city, offer.title, offer.description)
    with_district = sum(1 for o in offers if o.district)
    logger.info(
        "Otodom (%s): sparsowano %d ogłoszeń, %d z dzielnicą",
        target.city,
        len(offers),
        with_district,
    )
    return offers
