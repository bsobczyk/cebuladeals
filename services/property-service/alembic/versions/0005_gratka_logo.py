"""Logo portalu Gratka

Revision ID: 0005
Revises: 0004
Create Date: 2026-07-13

"""
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "UPDATE portals SET icon_url = '/assets/logo/gratka-logo.svg'"
        " WHERE name = 'Gratka'"
    )


def downgrade() -> None:
    op.execute("UPDATE portals SET icon_url = NULL WHERE name = 'Gratka'")
