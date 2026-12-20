-- Editable storefront announcements. Apply after the existing fulfilment settings migration.
ALTER TABLE threepees.site_settings
  ADD COLUMN IF NOT EXISTS announcements jsonb NOT NULL DEFAULT '[]'::jsonb;
