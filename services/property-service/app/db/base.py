"""Agreguje metadane wszystkich modeli — import dla Alembic (autogenerate)."""

from app.models.advertisement import Advertisement
from app.models.base import Base
from app.models.portal import Portal

__all__ = ["Base", "Advertisement", "Portal"]
