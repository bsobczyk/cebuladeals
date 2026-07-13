"""Galeria zdjęć i data publikacji na portalu

Revision ID: 0004
Revises: 0003
Create Date: 2026-07-13

"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Wszystkie zdjęcia ogłoszenia (thumbnail_url pozostaje jako miniatura)
    op.add_column(
        "advertisements", sa.Column("images", postgresql.ARRAY(sa.Text()))
    )
    # Data publikacji na portalu źródłowym (created_at = data dodania do bazy)
    op.add_column(
        "advertisements", sa.Column("published_at", sa.TIMESTAMP(timezone=True))
    )


def downgrade() -> None:
    op.drop_column("advertisements", "published_at")
    op.drop_column("advertisements", "images")
