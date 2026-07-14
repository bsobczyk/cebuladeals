"""Logo portalu Morizon

Revision ID: 0006
Revises: 0005
Create Date: 2026-07-14

"""
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        "UPDATE portals SET icon_url = '/assets/logo/morizon-logo.svg'"
        " WHERE name = 'Morizon'"
    )


def downgrade() -> None:
    op.execute("UPDATE portals SET icon_url = NULL WHERE name = 'Morizon'")
