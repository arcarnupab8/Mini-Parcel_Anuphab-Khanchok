-- Create indexes
CREATE INDEX idx_parcels_created_at
ON public.parcels (created_at DESC, id);

CREATE INDEX idx_parcels_status_created_at
ON public.parcels (status, created_at DESC, id);


-- Create trigger function
CREATE OR REPLACE FUNCTION public.update_parcels_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- Create trigger
CREATE TRIGGER trg_parcels_updated_at
BEFORE UPDATE ON public.parcels
FOR EACH ROW
EXECUTE FUNCTION public.update_parcels_updated_at();