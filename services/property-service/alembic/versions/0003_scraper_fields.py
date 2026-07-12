"""Pola pod scraper: cena całkowita, external_id, opcjonalne area/rooms, loga portali

Revision ID: 0003
Revises: 0002
Create Date: 2026-07-12

"""
import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("advertisements", sa.Column("price", sa.Numeric(12, 2)))
    op.add_column("advertisements", sa.Column("external_id", sa.String(64)))
    # Scraper nie zawsze zna metraż/liczbę pokoi z listy wyników
    op.alter_column(
        "advertisements", "area_m2", existing_type=sa.Numeric(6, 2), nullable=True
    )
    op.alter_column(
        "advertisements", "rooms_count", existing_type=sa.Integer(), nullable=True
    )

    op.execute(
        "UPDATE portals SET icon_url = '/assets/logo/olx-logo.png' WHERE name = 'OLX'"
    )
    op.execute(
        "UPDATE portals SET icon_url = '/assets/logo/otodom-logo.svg' WHERE name = 'Otodom'"
    )


def downgrade() -> None:
    op.execute("UPDATE portals SET icon_url = NULL WHERE name IN ('OLX', 'Otodom')")
    op.alter_column(
        "advertisements", "rooms_count", existing_type=sa.Integer(), nullable=False
    )
    op.alter_column(
        "advertisements", "area_m2", existing_type=sa.Numeric(6, 2), nullable=False
    )
    op.drop_column("advertisements", "external_id")
    op.drop_column("advertisements", "price")
