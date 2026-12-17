CREATE TABLE IF NOT EXISTS threepees.site_settings (
  id TEXT PRIMARY KEY CHECK (id = 'main'),
  announcements_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TEXT NOT NULL
);

ALTER TABLE threepees.site_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO threepees.site_settings(id, announcements_enabled, updated_at)
VALUES ('main', FALSE, to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
ON CONFLICT (id) DO NOTHING;
