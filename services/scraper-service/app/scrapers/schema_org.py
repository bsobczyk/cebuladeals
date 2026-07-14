"""
Wspólny parser portali renderujących listę ofert w schema.org (ld+json):
gratka.pl, morizon.pl, nieruchomosci-online.pl.

Wspólny szkielet: Product -> offers (AggregateOffer) -> offers[]
(Offer + Accommodation). Portale różnią się formatem identyfikatora
w URL-u oraz drobnymi wariantami zagnieżdżenia (Product bywa
w mainEntity CollectionPage, offers bywa listą, cena za m² bywa
w priceSpecification).
"""

import json
import logging
import re
from collections import Counter
from decimal import Decimal, InvalidOperation

from app.districts import _normalize, find_district, geo_resolver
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


def _find_product(blocks: list[dict]) -> dict | None:
    for block in blocks:
        if not isinstance(block, dict):
            continue
        if block.get("@type") == "Product":
            return block
        main = block.get("mainEntity")  # nieruchomosci-online: CollectionPage
        if isinstance(main, dict) and main.get("@type") == "Product":
            return main
    return None


def _offer_items(product: dict) -> list[dict]:
    offers = product.get("offers")
    if isinstance(offers, list):  # AggregateOffer bywa opakowany w listę
        offers = offers[0] if offers else {}
    return (offers or {}).get("offers") or []


def _city_name(blocks: list[dict], items: list[dict]) -> str | None:
    # Preferencja: ostatni breadcrumb (np. "Dąbrowa Górnicza")
    breadcrumbs = next(
        (b for b in blocks if isinstance(b, dict) and b.get("@type") == "BreadcrumbList"),
        None,
    )
    if breadcrumbs:
        elements = breadcrumbs.get("itemListElement") or []
        if elements:
            return elements[-1].get("name")
    # Fallback: najczęstsze addressLocality (gdy portal wpisuje tam miasto)
    localities = Counter(
        locality
        for item in items
        if (
            locality := ((item.get("itemOffered") or {}).get("address") or {}).get(
                "addressLocality"
            )
        )
    )
    return localities.most_common(1)[0][0] if localities else None


def _matches_city(locality: str, target: ScrapeTarget) -> bool:
    return _normalize(locality) == _normalize(target.city.replace("-", " "))


def parse_offers(
    html: str,
    target: ScrapeTarget,
    portal_name: str,
    offer_id_re: re.Pattern,
    locality_is_city: bool = False,
) -> list[ScrapedOffer]:
    blocks = _ld_json_blocks(html)

    product = _find_product(blocks)
    if not product:
        raise ValueError(f"Brak bloku Product (ld+json) w odpowiedzi {portal_name}")
    items = _offer_items(product)
    city_name = _city_name(blocks, items)

    offers: list[ScrapedOffer] = []
    skipped_other_city = 0
    for item in items:
        try:
            # Gdy addressLocality oznacza miasto (nieruchomosci-online),
            # odrzucamy doklejane do wyników ogłoszenia z sąsiednich miast.
            if locality_is_city:
                locality = (
                    (item.get("itemOffered") or {}).get("address") or {}
                ).get("addressLocality")
                if locality and not _matches_city(locality, target):
                    skipped_other_city += 1
                    continue
            offers.append(
                _item_to_offer(
                    item, city_name, target, portal_name, offer_id_re, locality_is_city
                )
            )
        except Exception:
            logger.exception(
                "%s: pominięto ogłoszenie url=%s",
                portal_name,
                item.get("url", "?")[:80],
            )
    if skipped_other_city:
        logger.info(
            "%s (%s): odrzucono %d ogłoszeń z innych miast",
            portal_name,
            target.city,
            skipped_other_city,
        )
    return offers


def _item_to_offer(
    item: dict,
    city_name: str | None,
    target: ScrapeTarget,
    portal_name: str,
    offer_id_re: re.Pattern,
    locality_is_city: bool = False,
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
    # nieruchomosci-online podaje cenę za m² wprost (UnitPriceSpecification MTK)
    spec = item.get("priceSpecification") or {}
    price_per_m2 = _decimal(spec.get("price")) if spec.get("unitCode") == "MTK" else None
    if price_per_m2 is None and price and area:
        price_per_m2 = round(price / area, 2)

    # Gratka/Morizon: addressLocality to dzielnica ("Ząbkowice");
    # nieruchomosci-online: addressLocality to miasto — dzielnicy szukamy
    # wtedy wyłącznie w tytule/opisie/slugu URL-a (i geokodowaniu ulicy)
    locality = address.get("addressLocality")
    district = (
        locality
        if locality and locality != city_name and not locality_is_city
        else None
    )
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
    target: ScrapeTarget,
    portal_name: str,
    offer_id_re: re.Pattern,
    locality_is_city: bool = False,
) -> list[ScrapedOffer]:
    html = await fetch_html(target.url)
    offers = parse_offers(html, target, portal_name, offer_id_re, locality_is_city)

    # Bezpiecznik: gdy strona zwróci inne miasto niż cel (np. listę
    # ogólnopolską przy złym URL-u), nie publikujemy śmieci.
    page_city = offers[0].city if offers else None
    if page_city and not _matches_city(page_city, target):
        logger.error(
            "%s: strona zwróciła miasto '%s' zamiast '%s' — pomijam wyniki (sprawdź URL celu)",
            portal_name,
            page_city,
            target.city,
        )
        return []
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
