import uuid

from sqlalchemy import Boolean, String, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Portal(Base):
    """Słownik portali ogłoszeniowych (Otodom, OLX, ...)."""

    __tablename__ = "portals"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    name: Mapped[str] = mapped_column(String(100), unique=True)
    url: Mapped[str | None] = mapped_column(Text)
    has_api: Mapped[bool | None] = mapped_column(Boolean, server_default=text("false"))
    icon_url: Mapped[str | None] = mapped_column(Text)
