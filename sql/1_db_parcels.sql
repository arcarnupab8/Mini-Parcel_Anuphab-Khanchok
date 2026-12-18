CREATE TABLE public.parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    tracking_number VARCHAR(50) NOT NULL UNIQUE,

    sender_name VARCHAR(255) NOT NULL,

    receiver_name VARCHAR(255) NOT NULL,

    destination TEXT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_parcels_status
        CHECK (
            status IN (
                'PENDING',
                'PACKED',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    CONSTRAINT chk_parcels_tracking_number
        CHECK (LENGTH(TRIM(tracking_number)) > 0),

    CONSTRAINT chk_parcels_sender_name
        CHECK (LENGTH(TRIM(sender_name)) > 0),

    CONSTRAINT chk_parcels_receiver_name
        CHECK (LENGTH(TRIM(receiver_name)) > 0),

    CONSTRAINT chk_parcels_destination
        CHECK (LENGTH(TRIM(destination)) > 0)
);