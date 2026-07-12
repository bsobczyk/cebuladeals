import json
import logging
import re
from decimal import Decimal, InvalidOperation

from app.models import ScrapedOffer
from app.scrapers.http import fetch_html
from app.targets import ScrapeTarget

logger = logging.getLogger(__name__)

STATE_RE = re.compile(r'window\.__PRERENDERED_STATE__\s*=\s*(".*?");', re.DOTALL)

MARKET_VALUES = {"wtórny", "pierwotny"}


def _decimal(value: object) -> Decimal | None:
    if value is None:
        return None
    try:
        return round(Decimal(str(value)), 2)
    except InvalidOperation:
        return None


def _param_map(ad: dict) -> dict[str, dict]:
    return {p["key"]: p for p in ad.get("params", [])}


def _parse_area(params: dict[str, dict]) -> Decimal | None:
    # np. {"key": "m", "value": "77 m²"}
    raw = params.get("m", {}).get("value", "")
    match = re.search(r"[\d.,]+", raw)
    if not match:
        return None
    return _decimal(match.group(0).replace(",", "."))

def _parse_rooms(params: dict[str, dict]) -> int | None:
    # np. "2 pokoje", "4 i więcej", "Kawalerka"
    raw = params.get("rooms", {}).get("value", "")
    if "kawalerka" in raw.lower():
        return 1
    match = re.search(r"\d+", raw)
    return int(match.group(0)) if match else None


def _parse_floor(params: dict[str, dict]) -> int | None:
    # normalizedValue np. "floor_1", "floor_0"; wartości typu "Parter" -> floor_0
    raw = params.get("floor_select", {}).get("normalizedValue", "")
    match = re.search(r"-?\d+", raw)
    return int(match.group(0)) if match else None


def parse_ads(html: str, target: ScrapeTarget) -> list[ScrapedOffer]:
    match = STATE_RE.search(html)
    if not match:
        raise ValueError("Brak window.__PRERENDERED_STATE__ w odpowiedzi OLX")

    # Stan jest podwójnie zakodowany: JSON-string zawierający JSON
    state = json.loads(json.loads(match.group(1)))
    ads = state.get("listing", {}).get("listing", {}).get("ads", [])

    offers: list[ScrapedOffer] = []
    for ad in ads:
        try:
            offers.append(_ad_to_offer(ad))
        except Exception:
            logger.exception("OLX: pominięto ogłoszenie id=%s", ad.get("id"))
    return offers


def _ad_to_offer(ad: dict) -> ScrapedOffer:
    params = _param_map(ad)
    location = ad.get("location") or {}

    # Część ogłoszeń na OLX to wpisy partnerskie z Otodom — externalUrl
    # wskazuje ogłoszenie źródłowe. Przypisujemy je do portalu Otodom
    # i używamy kanonicznego URL-a, żeby deduplikacja (UNIQUE url)
    # zadziałała względem natywnego scrapu Otodom.
    external_url = ad.get("externalUrl")
    if external_url and "otodom.pl" in external_url:
        portal_name = "Otodom"
        url = external_url
    else:
        portal_name = "OLX"
        url = ad["url"]

    regular_price = (ad.get("price") or {}).get("regularPrice") or {}
    market_raw = (params.get("market", {}).get("value") or "").lower()
    furniture_raw = params.get("furniture", {}).get("value")
    photos = ad.get("photos") or []

    price_per_m2_raw = params.get("price_per_m", {}).get("normalizedValue")

    return ScrapedOffer(
        portal_name=portal_name,
        external_id=str(ad["id"]),
        title=ad["title"][:255],
        url=url,
        thumbnail_url=photos[0] if photos else None,
        city=location.get("cityName"),
        district=location.get("districtName"),
        price=_decimal(regular_price.get("value")),
        price_per_m2=_decimal(price_per_m2_raw),
        area_m2=_parse_area(params),
        rooms_count=_parse_rooms(params),
        floor=_parse_floor(params),
        building_type=params.get("builttype", {}).get("value"),
        market_type=market_raw if market_raw in MARKET_VALUES else None,
        advertiser_type="firmowy" if ad.get("isBusiness") else "prywatny",
        is_furnished=(furniture_raw == "Tak") if furniture_raw else None,
        description=ad.get("description") or None,
    )


async def scrape(target: ScrapeTarget) -> list[ScrapedOffer]:
    html = await fetch_html(target.url)
    offers = parse_ads(html, target)
    logger.info("OLX (%s): sparsowano %d ogłoszeń", target.city, len(offers))
    return offers
