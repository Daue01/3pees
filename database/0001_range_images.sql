-- Optional repair. The complete Supabase setup is in database/0000_store.sql.
DO $range_images$
BEGIN
  IF to_regclass('threepees.media') IS NOT NULL THEN
    CREATE TABLE IF NOT EXISTS threepees.range_images (
      profile_id text PRIMARY KEY,
      media_id text NOT NULL REFERENCES threepees.media(id),
      updated_at timestamptz NOT NULL
    );
    ALTER TABLE threepees.range_images ENABLE ROW LEVEL SECURITY;
    CREATE INDEX IF NOT EXISTS range_images_media ON threepees.range_images(media_id);
  END IF;
END;
$range_images$;

SELECT CASE
  WHEN to_regclass('threepees.media') IS NULL
    THEN 'Run the entire database/0000_store.sql file in this Supabase project first.'
  WHEN to_regclass('threepees.range_images') IS NOT NULL
    THEN 'Product images are ready.'
END AS status;
