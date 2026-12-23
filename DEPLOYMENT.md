# Supabase Edge Function deployment

The frontend is static HTML, CSS and JavaScript. The store Supabase Edge
Function handles the catalogue, owner login, uploads, inventory, orders and
payments. Netlify and Vercel forward `/api/*` and `/media/*` to that function
using their checked-in routing configuration. cPanel/Apache uses the included
PHP proxy. Keeping these paths on the storefront domain preserves secure login
cookies.

## Supabase

Use project mtqvfdoamddzptvljvwe, matching the current project URL.
Before running setup on an existing database, inspect its schema and migrations.
For a new database, run database/0000_store.sql in the SQL Editor.
This contains the complete schema and initial catalogue. Review initial stock
before accepting orders.

Create or select the confirmed store owner's Supabase Auth account. Set these
Edge Function secrets in the project's dashboard.

| Secret | Value |
| --- | --- |
| SITE_URL | https://3pees.vercel.app (or the exact production domain shown in Vercel) |
| STORE_ADMIN_USER_ID | `f36405d3-b3a4-465a-8cf0-34a4dc6379a3` |
| STORE_SERVICE_ROLE_KEY | Supabase secret key used only to send staff invitations. Keep it private. |
| STORE_DATABASE_URL | Optional transaction pooler URL, including a URL-encoded password. Defaults to Supabase's built-in SUPABASE_DB_URL. |
| STORE_PUBLISHABLE_KEY | Optional key override. Defaults to Supabase's built-in project keys. |
| PAYSTACK_SECRET_KEY | Optional. Leave empty for bank transfers only. |
| RESEND_API_KEY | Optional until Resend is configured. Keep this server-side. |
| RESEND_FROM_EMAIL | `3Pees Store <no-reply@3peesfoods.com.ng>` after verifying the domain in Resend. |
| ORDER_NOTIFICATION_EMAIL | Optional override for the recipient configured in `threepees.site_settings`. |

Supabase supplies SUPABASE_URL and database credentials inside hosted Edge
Functions. Do not upload the root .env as function secrets. Custom settings use
the STORE_ prefix because SUPABASE_ is reserved.

Deploy from the repository root with an authenticated Supabase CLI.

Apply `supabase/migrations/20261216010000_recipes_and_staff.sql` to the store
database before deploying the recipe and staff dashboard changes. Set
`STORE_SERVICE_ROLE_KEY` in the Supabase Edge Function secrets to enable staff
invitations. This key stays server-side.

Apply `supabase/migrations/20261216220335_order_customer_type_and_transfer_reports.sql`
in the intended project's Supabase SQL Editor before deploying the invoice
checkout update. This adds personal/business order type and the one-report-per-
order index. Use Git Bash from the repository root to deploy the Edge Function.

Apply `supabase/migrations/20261217054219_announcements_visibility_setting.sql`
as well so the Admin announcement toggle can persist across visitors.

Apply `supabase/migrations/20261222090000_email_notification_settings.sql`
before deploying the updated email handler. This stores
`info@3peesfoods.com.ng` as the notification inbox in `threepees.site_settings`.
`ORDER_NOTIFICATION_EMAIL` may be set as a Supabase Edge Function secret to
override that address; leave it unset to use the database value.

The delivery and pickup update also needs
`supabase/migrations/20261217110000_fulfilment_delivery_settings.sql` on an
existing database. Review the target project's current schema, then run this
file in that project's SQL Editor before deploying the updated Edge Function.
This migration adds fulfillment mode and landmark fields to orders, plus
delivery areas, opening hours and pickup instructions to site settings. It is
prepared in the repository and has not been applied to the hosted database.
Configure areas, fees, estimated delivery times and weekly opening hours in the
Admin settings after deployment. Until areas are configured, customers can
choose pickup while delivery remains unavailable. Empty opening hours mean
online ordering is accepted at all times.

    npx supabase functions deploy store --project-ref mtqvfdoamddzptvljvwe

## Transactional email with Resend

The code sends branded customer order confirmations, payment updates, and itemized
receipts, plus store notifications for new orders, reported bank transfers, and
contact-form enquiries. An admin can email the selected monthly sales report
from the Store overview. These messages use `3Pees Store` as the sender name and
a no-reply address; contact-form notifications include the visitor's address as
Reply-To. Checkout notifications remain best-effort and do not block checkout.

Create a Resend account, verify `3peesfoods.com.ng`, and generate an API key.
Set `RESEND_API_KEY` and
`RESEND_FROM_EMAIL=3Pees Store <no-reply@3peesfoods.com.ng>` in the Supabase
Edge Function secrets. Leave `ORDER_NOTIFICATION_EMAIL` unset to use the
address stored by the migration, or set it as a secret override. Delivery
remains disabled until the API key and verified sender are configured. The
mailbox's IMAP/SMTP password is not used by this application; keep mail
credentials out of source control and deployment logs.
See the [Resend send-email API example](https://resend.com/aws-lambda).

    supabase functions deploy store --project-ref mtqvfdoamddzptvljvwe

The CLI bundles the shared modules imported by supabase/functions/store/index.ts.
The Deno import map pins postgres to version 3.4.7.
The function's verify_jwt setting is false because browsing and webhooks are
public. The function checks the owner's or an active staff member's Auth session
on admin requests, checks the storefront origin for browser writes, and validates
payment webhook signatures. Only the owner can invite or disable staff. Local
admin access is never enabled in the hosted function.

## Netlify

Deploy the repository root to the existing Netlify site. The checked-in
netlify.toml sets npm run build and dist/site and includes the proxy rules.
Keep backend credentials in Supabase. A static folder upload without these
proxy rules leaves the backend disconnected.

Deploy the Edge Function before publishing the frontend routing change.
Future changes to backend modules also require a Supabase function deployment.
A Netlify frontend deployment alone does not deploy Supabase functions.

## Vercel

The checked-in vercel.json sets npm run build, serves dist/site, forwards /api/*
and /media/* to the Supabase Edge Function, and preserves the admin no-index
headers. Deploy the repository root from the connected Git project. Set SITE_URL
in Supabase to the exact Vercel production domain. Keep database credentials and
payment keys in Supabase Edge Function secrets. Vercel frontend deployments do
not deploy Supabase functions.

## cPanel / Apache

Run `npm run build` locally and upload the contents of `dist/site` (including
the hidden `.htaccess` file and `api-proxy.php`) to the cPanel document root,
usually `public_html`. The `.htaccess` rules route `/api/*` and `/media/*`
through the PHP proxy to the Supabase Edge Function, preserving the storefront
origin for secure cookies and request checks. Enable PHP with the cURL extension
in cPanel. If the host disables `.htaccess` rewrites, ask the hosting provider
to enable Apache `mod_rewrite`. The same rules redirect `.html` page URLs to
clean paths and resolve those paths back to the matching HTML files.

Set `SITE_URL` in Supabase to the exact HTTPS production origin used by cPanel,
then deploy the Supabase Edge Function and apply required database migrations.
Check `https://your-domain.example/api/products` directly; it should return a
JSON catalogue. If it does not, verify that `.htaccess` and `api-proxy.php` were
uploaded and that PHP cURL is enabled.

## Verify the published store

1. Open `/api/products` on the production domain and confirm a JSON catalogue.
2. Open /admin.html, or use Store administration in the footer.
3. Sign in with the configured owner's email and password.
4. Upload and publish an image, create a product, and confirm it appears in the shop.
5. Change its stock and confirm the shop shows the new quantity.
6. Submit a test bank-transfer order and confirm it appears in admin.

For Paystack, set the test secret and register
https://3pees.netlify.app/api/payments/paystack/webhook as the webhook.
Confirm a test checkout before configuring live payments. SITE_URL controls
the payment return origin and must match the public storefront.

## Local verification

    npm test
    npm run build

Tests use an isolated database and simulated Auth/payment responses. They do not
change production stock or charge customers. Edge tests exercise the same
request handler used by the function. Hosted proxy behavior still needs the live
checks above after deployment.

Uploaded images remain in the private PostgreSQL media table. The Edge Function
handles upload and retrieval. Supabase Storage is not required by this
implementation.
