"""Portal Nieruchomosci-online z logo

Revision ID: 0007
Revises: 0006
Create Date: 2026-07-14

"""
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        INSERT INTO portals (name, url, has_api, icon_url)
        VALUES (
            'Nieruchomosci-online',
            'https://www.nieruchomosci-online.pl',
            false,
            '/assets/logo/nieruch-logo.svg'
        )
        ON CONFLICT (name) DO UPDATE SET icon_url = EXCLUDED.icon_url
        """
    )


def downgrade() -> None:
    op.execute("DELETE FROM portals WHERE name = 'Nieruchomosci-online'")
