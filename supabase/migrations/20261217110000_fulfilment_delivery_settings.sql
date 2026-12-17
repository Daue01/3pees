BEGIN;

ALTER TABLE threepees.orders
  ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'delivery'
    CHECK (fulfillment_mode IN ('delivery', 'pickup')),
  ADD COLUMN IF NOT EXISTS landmark TEXT NOT NULL DEFAULT '';

ALTER TABLE threepees.site_settings
  ADD COLUMN IF NOT EXISTS delivery_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS opening_hours JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pickup_instructions TEXT NOT NULL DEFAULT '';

COMMIT;
