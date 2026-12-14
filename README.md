# 3PeEs Foods

The storefront uses a Node.js API with Supabase PostgreSQL, Supabase Auth for the store owner, and Paystack hosted checkout. Bank transfer remains available. The active project is this directory. The nested `3pees/` folder is an older source snapshot.

## Run locally

Use Node.js 22.13+ or 24 LTS. From the project root, run the following commands in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env
npm start
```

Skip the copy if you already have an `.env` file. Visit [the shop](http://localhost:3000/shop.html), [checkout](http://localhost:3000/checkout.html), [tracking](http://localhost:3000/track.html) or [admin](http://localhost:3000/admin.html).

With the Supabase settings blank, the loopback-only development server uses embedded PostgreSQL in `.data/postgres`. It applies the migrations on startup and grants local admin access. A deployed function never enables local admin or falls back to a local database.

## Connect a new Supabase project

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
| `SUPABASE_ADMIN_USER_ID` | Confirmed owner's Supabase Auth user UUID |
| `SITE_URL` | Exact public HTTPS origin for the store. Local default is `http://localhost:3000`. |
| `PAYSTACK_SECRET_KEY` | Paystack test secret for testing. Leave blank for bank transfers only. |

Tables are grouped in the private `threepees` schema with row-level security. `product_categories` is the category lookup for products; orders own their item and event history; payment attempts and receipts are stored separately; `range_images` references uploaded media. Product and order timestamps use PostgreSQL `timestamptz`. Do not add this schema to the public Data API. The server stores uploaded image bytes with their metadata in PostgreSQL. JPG, PNG and WebP uploads are limited to 4 MB. Only published media is public.

## Payment and hosting

1. Deploy the **repository root** to Vercel using the Other preset, `npm run build` and `dist/site` as the static output. Include the `api/` functions. Uploading only the generated static folder leaves checkout disconnected.
2. Set `SITE_URL` to the storefront origin and use that same origin for checkout and return visits. Set `PAYSTACK_SECRET_KEY` to the test secret from [Paystack API Keys & Webhooks](https://dashboard.paystack.com/#/settings/developers). Redeploy after changing the environment.
3. In Paystack's test webhook field, enter `https://YOUR-STORE-DOMAIN/api/payments/paystack/webhook`, replacing the host. Allow public POST requests to this endpoint. The server checks the raw request signature using the Paystack secret. If your account uses a separate timestamped signing secret, set `PAYSTACK_WEBHOOK_SECRET` for that signature format. Each transaction sets its own callback to `SITE_URL/track.html`.
4. Check `/api/products` for 33 products and `onlinePayment: true`. Place a test order, choose Paystack and click the payment button after placing the order. The server generates a link for that order using its stored subtotal in NGN kobo. No static payment link or browser API key is needed.
5. Confirm the return page shows paid and the admin dashboard has one payment event. Also try bank transfer and confirm it stays unpaid until the owner records the transfer reference. Verify the displayed GTBank details with the owner before launch.
6. For live checkout, configure the live webhook and secret in production after test checkout passes. Keep live keys out of development and previews.

Paystack covers the products only. Delivery is arranged separately. The server checks amount, currency, reference and customer email before confirming payment. A signed webhook can confirm payment if the browser closes. Check the order timeline for payments received after cancellation or duplicate charges. Refunds must be handled in Paystack.

Customers can reopen recent orders in the same browser for 30 days using an HttpOnly cookie. The private tracking link also works on another device. Bank transfers require owner confirmation in `/admin.html`. Existing WhatsApp quote links use `WHATSAPP_BUSINESS_NUMBER` in `js/app.js`.

## Checks

```powershell
npm test
npm run build
```

Tests use an isolated database and simulated Paystack and Supabase Auth responses. No money moves and no hosted account is needed.
