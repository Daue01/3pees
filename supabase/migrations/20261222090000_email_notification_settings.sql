-- Store the notification inbox in site settings; mail provider credentials stay in Edge Function secrets.
ALTER TABLE threepees.site_settings
  ADD COLUMN IF NOT EXISTS order_notification_email TEXT NOT NULL
    DEFAULT 'info@3peesfoods.com.ng';
