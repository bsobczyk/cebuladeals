"""
Wspólny parser portali grupy Morizon-Gratka (gratka.pl, morizon.pl).

Oba serwisy renderują listę ofert w bloku schema.org (ld+json):
Product -> offers (AggregateOffer) -> offers[] (Offer + Accommodation).
Różnią się tylko formatem identyfikatora ogłoszenia w URL-u.
"""

import json
import logging
import re
from decimal import Decimal, InvalidOperation

from app.districts import find_district, geo_resolver
from app.models import ScrapedOffer
from app.scrapers.http import fetch_html
from app.targets import ScrapeTarget

logger = logging.getLogger(__name__)

LD_JSON_RE = re.compile(
    r'<script type="application/ld\+json"[^>]*>(.*?)</script>', re.DOTALL
)


def _decimal(value: object) -> Decimal | None:
    if value is None:
        return None
    try:
        return round(Decimal(str(value)), 2)
    except InvalidOperation:
        return None


def _ld_json_blocks(html: str) -> list[dict]:
    blocks = []
    for raw in LD_JSON_RE.findall(html):
        try:
            blocks.append(json.loads(raw))
        except json.JSONDecodeError:
            continue
    return blocks


def parse_offers(
    html: str, target: ScrapeTarget, portal_name: str, offer_id_re: re.Pattern
) -> list[ScrapedOffer]:
    blocks = _ld_json_blocks(html)

    product = next(
        (b for b in blocks if isinstance(b, dict) and b.get("@type") == "Product"),
        None,
    )
    if not product:
        raise ValueError(f"Brak bloku Product (ld+json) w odpowiedzi {portal_name}")
    items = (product.get("offers") or {}).get("offers") or []

    # Nazwa miasta z breadcrumbów (ostatni element, np. "Dąbrowa Górnicza")
    city_name: str | None = None
    breadcrumbs = next(
        (b for b in blocks if isinstance(b, dict) and b.get("@type") == "BreadcrumbList"),
        None,
    )
    if breadcrumbs:
        elements = breadcrumbs.get("itemListElement") or []
        if elements:
            city_name = elements[-1].get("name")

    offers: list[ScrapedOffer] = []
    for item in items:
        try:
            offers.append(
                _item_to_offer(item, city_name, target, portal_name, offer_id_re)
            )
        except Exception:
            logger.exception(
                "%s: pominięto ogłoszenie url=%s",
                portal_name,
                item.get("url", "?")[:80],
            )
    return offers


def _item_to_offer(
    item: dict,
    city_name: str | None,
    target: ScrapeTarget,
    portal_name: str,
    offer_id_re: re.Pattern,
) -> ScrapedOffer:
    url = item["url"]
    id_match = offer_id_re.search(url)
    if not id_match:
        raise ValueError(f"Brak ID ogłoszenia w URL {url}")

    accommodation = item.get("itemOffered") or {}
    address = accommodation.get("address") or {}
    floor_size = accommodation.get("floorSize") or {}

    price = _decimal(item.get("price"))
    area = _decimal(floor_size.get("value"))
    price_per_m2 = round(price / area, 2) if price and area else None

    # addressLocality to zwykle dzielnica ("Ząbkowice"); gdy portal poda
    # samo miasto, dzielnicę próbujemy wyłuskać z tytułu/opisu/sluga URL-a
    locality = address.get("addressLocality")
    district = locality if locality and locality != city_name else None
    description = accommodation.get("description")
    if not district:
        district = find_district(target.city, item.get("name"), description, url)

    image = item.get("image")

    return ScrapedOffer(
        portal_name=portal_name,
        external_id=id_match.group(1),
        title=item["name"][:255],
        url=url,
        thumbnail_url=image,
        images=[image] if image else [],
        city=city_name,
        district=district,
        address=address.get("streetAddress"),
        price=price,
        price_per_m2=price_per_m2,
        area_m2=area,
        rooms_count=accommodation.get("numberOfRooms"),
        floor=accommodation.get("floorLevel"),
        description=description,
    )


async def scrape_platform(
    target: ScrapeTarget, portal_name: str, offer_id_re: re.Pattern
) -> list[ScrapedOffer]:
    html = await fetch_html(target.url)
    offers = parse_offers(html, target, portal_name, offer_id_re)
    for offer in offers:
        # Ostatnia deska ratunku: geokodowanie ulicy (platforma nie daje współrzędnych)
        if not offer.district and offer.address and offer.city:
            offer.district = await geo_resolver.resolve_by_address(
                offer.address, offer.city
            )
    with_district = sum(1 for o in offers if o.district)
    logger.info(
        "%s (%s): sparsowano %d ogłoszeń, %d z dzielnicą",
        portal_name,
        target.city,
        len(offers),
        with_district,
    )
    return offers
