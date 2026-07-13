import enum
import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class MarketType(str, enum.Enum):
    SECONDARY = "wtórny"
    PRIMARY = "pierwotny"


# Typ enum tworzy migracja 0001 — ORM ma go tylko używać (create_type=False),
# a w bazie przechowywane są wartości ("wtórny"), nie nazwy członków enuma.
market_type_enum = Enum(
    MarketType,
    name="market_type",
    values_callable=lambda e: [m.value for m in e],
    create_type=False,
)


class Advertisement(Base):
    """Ogłoszenie nieruchomości — odwzorowanie 1:1 tabeli z db_scheme.sql."""

    __tablename__ = "advertisements"

    # Pola systemowe i identyfikatory
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    title: Mapped[str] = mapped_column(String(255))
    portal_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("portals.id")
    )
    url: Mapped[str] = mapped_column(Text, unique=True)
    thumbnail_url: Mapped[str | None] = mapped_column(Text)
    images: Mapped[list[str] | None] = mapped_column(ARRAY(Text))
    external_id: Mapped[str | None] = mapped_column(String(64))
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=text("CURRENT_TIMESTAMP")
    )

    # Lokalizacja i podstawowe parametry
    city: Mapped[str | None] = mapped_column(String(100))
    district: Mapped[str | None] = mapped_column(String(100))
    address: Mapped[str | None] = mapped_column(String(255))
    price: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    price_per_m2: Mapped[Decimal | None] = mapped_column(Numeric(12, 2))
    area_m2: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    rooms_count: Mapped[int | None] = mapped_column(Integer)
    floor: Mapped[int | None] = mapped_column(Integer)
    is_high_ground_floor: Mapped[bool | None] = mapped_column(
        Boolean, server_default=text("false")
    )
    building_type: Mapped[str | None] = mapped_column(String(100))
    is_two_story: Mapped[bool | None] = mapped_column(
        Boolean, server_default=text("false")
    )

    # Finanse i stan prawny
    rent_currency_amount: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))
    market_type: Mapped[MarketType | None] = mapped_column(market_type_enum)
    ownership_form: Mapped[str | None] = mapped_column(String(100))
    advertiser_type: Mapped[str | None] = mapped_column(String(50))
    available_from: Mapped[date | None] = mapped_column(Date)

    # Stan techniczny i udogodnienia
    heating_type: Mapped[str | None] = mapped_column(String(100))
    finishing_state: Mapped[str | None] = mapped_column(String(100))
    is_furnished: Mapped[bool | None] = mapped_column(Boolean)
    has_balcony: Mapped[bool | None] = mapped_column(
        Boolean, server_default=text("false")
    )
    has_elevator: Mapped[bool | None] = mapped_column(
        Boolean, server_default=text("false")
    )
    has_basement: Mapped[bool | None] = mapped_column(
        Boolean, server_default=text("false")
    )

    # Opis i stan budynku
    renovation_details: Mapped[str | None] = mapped_column(Text)
    building_condition_notes: Mapped[str | None] = mapped_column(Text)
    neighborhood_notes: Mapped[str | None] = mapped_column(Text)
    full_description: Mapped[str | None] = mapped_column(Text)
