"""Seed słownika portali ogłoszeniowych

Revision ID: 0002
Revises: 0001
Create Date: 2026-07-09

"""
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels = None
depends_on = None

SEED_NAMES = ("Otodom", "OLX", "Gratka", "Morizon")


def upgrade() -> None:
    op.execute(
        """
        INSERT INTO portals (name, url, has_api) VALUES
            ('Otodom', 'https://www.otodom.pl', false),
            ('OLX', 'https://www.olx.pl', false),
            ('Gratka', 'https://gratka.pl', false),
            ('Morizon', 'https://www.morizon.pl', false)
        ON CONFLICT (name) DO NOTHING
        """
    )


def downgrade() -> None:
    names = ", ".join(f"'{n}'" for n in SEED_NAMES)
    op.execute(f"DELETE FROM portals WHERE name IN ({names})")
