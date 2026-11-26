CREATE TABLE range_images (profile_id TEXT PRIMARY KEY, media_id TEXT NOT NULL REFERENCES media(id), updated_at TEXT NOT NULL);
CREATE INDEX range_images_media ON range_images(media_id);
