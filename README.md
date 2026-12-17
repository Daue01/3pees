# 3PeEs Foods

The production storefront is static HTML, CSS and JavaScript on Netlify. Supabase Edge Functions handle the database, owner login, uploads, inventory, orders and payments. Follow [DEPLOYMENT.md](DEPLOYMENT.md) for the current production setup. Bank transfer remains available.

## Run locally

Use Node.js 22.13+ or 24 LTS. From the project root, run the following commands in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env
npm start
```

Skip the copy if you already have an `.env` file. Visit [the shop](http://localhost:3000/shop.html), [checkout](http://localhost:3000/checkout.html), [tracking](http://localhost:3000/track.html) or [admin](http://localhost:3000/admin.html).

With the Supabase settings blank, the loopback-only development server uses embedded PostgreSQL in `.data/postgres`. It applies the migrations on startup and grants local admin access. A deployed function never enables local admin or falls back to a local database.

## Local Node development connection

Production uses the Edge Function secrets in [DEPLOYMENT.md](DEPLOYMENT.md). The variables below are for the optional local Node development server.

1. In the intended account, create a separate project for 3PeEs. Open the [Supabase dashboard](https://supabase.com/dashboard) and select the project.
2. In Supabase SQL Editor, start a new query, paste the entire [database/0000_store.sql](database/0000_store.sql) file and click **Run**. This script includes all PostgreSQL migrations. [supabase/setup.sql](supabase/setup.sql) is an identical copy. Stop after this step. Files 0001 through 0006 are optional. The first can repair the product image mapping, and the others only check existing data and tables. In the Supabase Table Editor, select the `threepees` schema to see the store tables.
3. Check the initial catalogue with the query below. Expect 33 products and 165 units. Review stock before taking orders. These are initial quantities. Historical orders, uploaded media and inventory changes from another system require a separate import.
4. In Authentication → Users, create or invite the store owner. Set a password, confirm the email and copy the user UUID. Only this UUID can access administration.
5. Fill the server environment variables below and restart the server. Use the same variables on the hosting provider. Keep database credentials and payment keys out of HTML, client scripts, repositories and chat.

```sql
select count(*) as products, sum(stock) as units
from threepees.products
where status = 'published';
```

| Variable | Value |
| --- | --- |
| `SUPABASE_DB_URL` | PostgreSQL connection URI from Connect → Transaction pooler, port 6543. Replace the password placeholder with the URL-encoded database password. Use the database owner that ran the migration. |
| `SUPABASE_URL` | Project URL from the project settings, without a trailing slash |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key from API Keys |
| `SUPABASE_ADMIN_USER_ID` | Owner's Supabase Auth user UUID, currently `f36405d3-b3a4-465a-8cf0-34a4dc6379a3` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase secret key used to invite and disable staff accounts |
| `SITE_URL` | Exact public HTTPS origin for the store. Local default is `http://localhost:3000`. |
| `PAYSTACK_SECRET_KEY` | Paystack test secret for testing. Leave blank for bank transfers only. |

Tables are grouped in the private `threepees` schema with row-level security. `product_categories` is the category lookup for products; orders own their item and event history; recipes and staff access are stored privately as well. Product and order timestamps use PostgreSQL `timestamptz`. Do not add this schema to the public Data API. The server stores uploaded image bytes with their metadata in PostgreSQL. JPG, PNG and WebP uploads are limited to 4 MB. Only published media and recipes are public. The recipe and staff tables are created by the latest migration in `supabase/migrations`.

## Payments and tracking

Paystack covers the products only. Delivery is arranged separately. The server checks amount, currency, reference and customer email before confirming payment. A signed webhook can confirm payment if the browser closes. Check the order timeline for payments received after cancellation or duplicate charges. Refunds must be handled in Paystack.

Customers can reopen recent orders in the same browser for 30 days using an HttpOnly cookie. The private tracking link also works on another device. Bank transfers require owner confirmation in `/admin.html`. Existing WhatsApp quote links use `WHATSAPP_BUSINESS_NUMBER` in `js/app.js`.

## Checks

```powershell
npm test
npm run build
```

Tests use an isolated database and simulated Paystack and Supabase Auth responses. No money moves and no hosted account is needed.
