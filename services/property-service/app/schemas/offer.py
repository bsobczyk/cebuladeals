import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.advertisement import MarketType


class OfferBase(BaseModel):
    # Pola wymagane (NOT NULL w schemacie bazy)
    title: str = Field(min_length=1, max_length=255)
    portal_id: uuid.UUID
    url: str = Field(min_length=1)

    # Parametry — opcjonalne od migracji 0003 (scraper nie zawsze je zna)
    area_m2: Decimal | None = Field(
        default=None, gt=0, le=Decimal("9999.99"), decimal_places=2
    )
    rooms_count: int | None = Field(default=None, ge=0)
    external_id: str | None = Field(default=None, max_length=64)
    images: list[str] | None = None
    published_at: datetime | None = None

    # Lokalizacja i podstawowe parametry
    thumbnail_url: str | None = None
    city: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=255)
    price: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    price_per_m2: Decimal | None = Field(default=None, gt=0, decimal_places=2)
    floor: int | None = None
    is_high_ground_floor: bool = False
    building_type: str | None = Field(default=None, max_length=100)
    is_two_story: bool = False

    # Finanse i stan prawny
    rent_currency_amount: Decimal | None = Field(default=None, ge=0, decimal_places=2)
    market_type: MarketType | None = None
    ownership_form: str | None = Field(default=None, max_length=100)
    advertiser_type: str | None = Field(default=None, max_length=50)
    available_from: date | None = None

    # Stan techniczny i udogodnienia
    heating_type: str | None = Field(default=None, max_length=100)
    finishing_state: str | None = Field(default=None, max_length=100)
    is_furnished: bool | None = None
    has_balcony: bool = False
    has_elevator: bool = False
    has_basement: bool = False

    # Opis i stan budynku
    renovation_details: str | None = None
    building_condition_notes: str | None = None
    neighborhood_notes: str | None = None
    full_description: str | None = None


class OfferCreate(OfferBase):
    """Payload POST /offers."""


class OfferRead(OfferBase):
    """Odpowiedź API — pola bazowe + wartości nadawane przez bazę."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class OfferPage(BaseModel):
    """Strona wyników GET /offers."""

    items: list[OfferRead]
    total: int
    page: int
    page_size: int
