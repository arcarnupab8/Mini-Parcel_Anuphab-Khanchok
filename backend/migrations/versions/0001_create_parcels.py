"""Establish an Alembic baseline for the existing parcels schema.

Revision ID: 0001_create_parcels
Revises:
Create Date: 2026-12-17
"""
from typing import Sequence, Union

from alembic import op

revision: str = "0001_create_parcels"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
    CREATE TABLE IF NOT EXISTS public.parcels (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tracking_number VARCHAR(50) NOT NULL UNIQUE,
        sender_name VARCHAR(255) NOT NULL,
        receiver_name VARCHAR(255) NOT NULL,
        destination TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
    """)
    op.execute("""
    DO $$ BEGIN
        ALTER TABLE public.parcels ADD CONSTRAINT chk_parcels_status
        CHECK (status IN ('PENDING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'));
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
    """)
    op.execute("""
    DO $$ BEGIN
        ALTER TABLE public.parcels ADD CONSTRAINT chk_parcels_tracking_number
        CHECK (LENGTH(TRIM(tracking_number)) > 0);
        ALTER TABLE public.parcels ADD CONSTRAINT chk_parcels_sender_name
        CHECK (LENGTH(TRIM(sender_name)) > 0);
        ALTER TABLE public.parcels ADD CONSTRAINT chk_parcels_receiver_name
        CHECK (LENGTH(TRIM(receiver_name)) > 0);
        ALTER TABLE public.parcels ADD CONSTRAINT chk_parcels_destination
        CHECK (LENGTH(TRIM(destination)) > 0);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_parcels_created_at ON public.parcels (created_at DESC, id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_parcels_status_created_at ON public.parcels (status, created_at DESC, id)")
    op.execute("""
    CREATE OR REPLACE FUNCTION public.update_parcels_updated_at()
    RETURNS TRIGGER AS $fn$
    BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END;
    $fn$ LANGUAGE plpgsql
    """)
    op.execute("""
    DO $$ BEGIN
        CREATE TRIGGER trg_parcels_updated_at
        BEFORE UPDATE ON public.parcels
        FOR EACH ROW EXECUTE FUNCTION public.update_parcels_updated_at();
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
    """)


def downgrade() -> None:
    pass
