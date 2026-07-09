"""Initial schema: PostGIS + portals, advertisements, crm_contacts (z db_scheme.sql)

Revision ID: 0001
Revises:
Create Date: 2026-07-09

"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: str | None = None
branch_labels = None
depends_on = None

# Typ tworzony jawnie w upgrade() — create_type=False, żeby create_table go nie duplikował
market_type = postgresql.ENUM(
    "wtórny", "pierwotny", name="market_type", create_type=False
)


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.execute("CREATE TYPE market_type AS ENUM ('wtórny', 'pierwotny')")

    op.create_table(
        "portals",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("url", sa.Text()),
        sa.Column("has_api", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("icon_url", sa.Text()),
    )

    op.create_table(
        "advertisements",
        # Pola systemowe i identyfikatory
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column(
            "portal_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("portals.id"),
            nullable=False,
        ),
        sa.Column("url", sa.Text(), nullable=False, unique=True),
        sa.Column("thumbnail_url", sa.Text()),
        sa.Column(
            "created_at",
            sa.TIMESTAMP(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column(
            "updated_at",
            sa.TIMESTAMP(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        # Lokalizacja i podstawowe parametry
        sa.Column("city", sa.String(100)),
        sa.Column("district", sa.String(100)),
        sa.Column("address", sa.String(255)),
        sa.Column("price_per_m2", sa.Numeric(12, 2)),
        sa.Column("area_m2", sa.Numeric(6, 2), nullable=False),
        sa.Column("rooms_count", sa.Integer(), nullable=False),
        sa.Column("floor", sa.Integer()),
        sa.Column(
            "is_high_ground_floor", sa.Boolean(), server_default=sa.text("false")
        ),
        sa.Column("building_type", sa.String(100)),
        sa.Column("is_two_story", sa.Boolean(), server_default=sa.text("false")),
        # Finanse i stan prawny
        sa.Column("rent_currency_amount", sa.Numeric(10, 2)),
        sa.Column("market_type", market_type),
        sa.Column("ownership_form", sa.String(100)),
        sa.Column("advertiser_type", sa.String(50)),
        sa.Column("available_from", sa.Date()),
        # Stan techniczny i udogodnienia
        sa.Column("heating_type", sa.String(100)),
        sa.Column("finishing_state", sa.String(100)),
        sa.Column("is_furnished", sa.Boolean()),
        sa.Column("has_balcony", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("has_elevator", sa.Boolean(), server_default=sa.text("false")),
        sa.Column("has_basement", sa.Boolean(), server_default=sa.text("false")),
        # Opis i stan budynku
        sa.Column("renovation_details", sa.Text()),
        sa.Column("building_condition_notes", sa.Text()),
        sa.Column("neighborhood_notes", sa.Text()),
        sa.Column("full_description", sa.Text()),
    )

    op.create_table(
        "crm_contacts",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            primary_key=True,
            server_default=sa.text("gen_random_uuid()"),
        ),
        sa.Column(
            "advertisement_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("advertisements.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "contact_date",
            sa.TIMESTAMP(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
        ),
        sa.Column("was_called", sa.Boolean(), server_default=sa.text("true")),
        sa.Column("agent_name", sa.String(100)),
        sa.Column("contact_summary", sa.Text(), nullable=False),
        sa.Column("next_action_date", sa.Date()),
        sa.Column("status", sa.String(50)),
    )

    op.execute(
        """
        CREATE OR REPLACE FUNCTION update_ad_timestamp()
        RETURNS TRIGGER AS $$
        BEGIN
           NEW.updated_at = CURRENT_TIMESTAMP;
           RETURN NEW;
        END;
        $$ language 'plpgsql'
        """
    )
    op.execute(
        """
        CREATE TRIGGER update_advertisements_modtime
            BEFORE UPDATE ON advertisements
            FOR EACH ROW
            EXECUTE PROCEDURE update_ad_timestamp()
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS update_advertisements_modtime ON advertisements")
    op.execute("DROP FUNCTION IF EXISTS update_ad_timestamp")
    op.drop_table("crm_contacts")
    op.drop_table("advertisements")
    op.drop_table("portals")
    op.execute("DROP TYPE market_type")
