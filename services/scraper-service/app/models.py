from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class ScrapedOffer(BaseModel):
    """Znormalizowane ogłoszenie z dowolnego portalu, gotowe do publikacji."""

    portal_name: str  # "OLX" | "Otodom" — musi odpowiadać nazwie w tabeli portals
    external_id: str
    title: str
    url: str
    thumbnail_url: str | None = None
    images: list[str] = []
    published_at: datetime | None = None  # data publikacji na portalu
    city: str | None = None
    district: str | None = None
    address: str | None = None  # ulica, np. "Aleja Zwycięstwa"
    # Współrzędne z portalu — tylko do geokodowania dzielnicy, nie publikowane
    latitude: float | None = None
    longitude: float | None = None
    price: Decimal | None = None
    price_per_m2: Decimal | None = None
    area_m2: Decimal | None = None
    rooms_count: int | None = None
    floor: int | None = None
    building_type: str | None = None
    market_type: str | None = None  # "wtórny" | "pierwotny"
    advertiser_type: str | None = None  # "prywatny" | "firmowy"
    is_furnished: bool | None = None
    description: str | None = None
