import logging

import httpx

from app.core.config import settings
from app.models import ScrapedOffer

logger = logging.getLogger(__name__)


class PublishResult:
    def __init__(self) -> None:
        self.created = 0
        self.skipped = 0
        self.errors = 0

    def as_dict(self) -> dict[str, int]:
        return {
            "created": self.created,
            "skipped": self.skipped,
            "errors": self.errors,
        }


async def get_portal_ids(client: httpx.AsyncClient) -> dict[str, str]:
    response = await client.get(f"{settings.property_api_url}/portals")
    response.raise_for_status()
    return {portal["name"]: portal["id"] for portal in response.json()}


def _payload(offer: ScrapedOffer, portal_id: str) -> dict:
    data = {
        "title": offer.title,
        "portal_id": portal_id,
        "url": offer.url,
        "external_id": offer.external_id,
        "thumbnail_url": offer.thumbnail_url,
        "images": offer.images or None,
        "published_at": offer.published_at.isoformat() if offer.published_at else None,
        "city": offer.city,
        "district": offer.district,
        "address": offer.address,
        "price": str(offer.price) if offer.price else None,
        "price_per_m2": str(offer.price_per_m2) if offer.price_per_m2 else None,
        "area_m2": str(offer.area_m2) if offer.area_m2 else None,
        "rooms_count": offer.rooms_count,
        "floor": offer.floor,
        "building_type": offer.building_type,
        "market_type": offer.market_type,
        "advertiser_type": offer.advertiser_type,
        "is_furnished": offer.is_furnished,
        "full_description": offer.description,
    }
    return {key: value for key, value in data.items() if value is not None}


async def publish(offers: list[ScrapedOffer]) -> PublishResult:
    """Zapisuje ogłoszenia przez publiczne API Property Service (POST /offers)."""
    result = PublishResult()
    async with httpx.AsyncClient(timeout=15.0) as client:
        portal_ids = await get_portal_ids(client)

        for offer in offers:
            portal_id = portal_ids.get(offer.portal_name)
            if not portal_id:
                logger.error("Brak portalu '%s' w bazie", offer.portal_name)
                result.errors += 1
                continue

            response = await client.post(
                f"{settings.property_api_url}/offers",
                json=_payload(offer, portal_id),
            )
            if response.status_code == 201:
                result.created += 1
            elif response.status_code == 409:
                result.skipped += 1  # duplikat URL — oferta już w bazie
            else:
                logger.error(
                    "POST /offers -> %d dla '%s': %s",
                    response.status_code,
                    offer.title[:60],
                    response.text[:200],
                )
                result.errors += 1
    return result
