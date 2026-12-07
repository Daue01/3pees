# 3PeEs Foods — Storefront & Administration

All HTML pages are at the top level, with styles, browser scripts, images, and backend code in organized folders:

```text
3pees/
├── index.html                 Homepage
├── shop.html                  Product catalogue
├── product.html               Product details
├── our-products.html          Product learning hub
├── learn-product.html         Product profile
├── cart.html / checkout.html  Basket and checkout
├── admin.html                 Store administration
├── track.html                 Order tracking
├── about.html, contact.html, recipes.html, ...
├── css/
│   ├── styles.css             Website styling
│   ├── admin.css              Admin and tracking styling
│   └── responsive.css         Mobile/tablet responsive layouts
├── js/
│   ├── app.js                 Storefront content and client interactions
│   ├── store-data.js          API product loader
│   ├── product-range.js       Sample product guidance profiles
│   ├── admin.js               Admin dashboard management
│   ├── tracking.js            Customer order tracking
│   └── responsive.js          Navigation accessibility
├── images/                    Logo, product photography, and placeholders
├── backend/                   Cloudflare Worker routing and database logic
├── database/                  SQL migrations and schema
├── tools/
│   ├── dev.mjs                Zero-dependency local dev server (SQLite)
│   └── build.mjs              Worker bundler
├── tests/                     Backend unit tests
└── package.json               Scripts (start, dev, build, test)
```

## Running the Application Locally

Start the local server with Node.js (v20+):

```sh
npm start
```

This launches the full application at **http://localhost:3000**:
- **Storefront:** http://localhost:3000/
- **Shop:** http://localhost:3000/shop.html
- **Admin Portal:** http://localhost:3000/admin.html (auto-authenticated in local dev)
- **Order Tracking:** http://localhost:3000/track.html

The server automatically initializes SQLite in `.data/store.db`, seeds sample catalogue items, and provides local media storage.

### Paystack checkout

The checkout sends the product subtotal to Paystack in NGN. The secret key is read only by the backend.

For local testing, configure matching Paystack test keys before starting the server:

```powershell
$env:PAYSTACK_PUBLIC_KEY = "pk_test_..."
$env:PAYSTACK_SECRET_KEY = "sk_test_..."
npm start
```

## Cloudflare deployment

The Cloudflare Worker serves the storefront through Cloudflare Static Assets and sends `/api/*` requests through the D1-backed backend. The production D1 database is `threepees-store`; the migrations in `database/` seed the catalogue and track future schema changes.

Install the locked dependencies and deploy from the project root:

```sh
npm ci
npm run deploy
```

Apply future schema changes from the project root:

```sh
npx wrangler d1 migrations apply threepees-store --remote
```

For payment setup, add these secrets to the deployed Worker:

```sh
wrangler secret put PAYSTACK_PUBLIC_KEY
wrangler secret put PAYSTACK_SECRET_KEY
```

Configure the Paystack dashboard webhook to call `https://your-domain.example/api/payments/paystack/webhook`. The endpoint must be reachable by Paystack without a visitor login. Set PAYSTACK_WEBHOOK_SECRET when using Paystack’s timestamped signing header. Checkout uses InlineJS v2 with the public key and a server-issued order reference. Never add a Paystack secret key to browser JavaScript or commit it to this repository.

Image uploads and the admin media library require an R2 bucket binding named `BUCKET`. Enable R2 for the Cloudflare account, create the `threepees-media` bucket, and add the binding before deploying to enable those features. Existing product photography is served as static assets and does not require R2.

### Vercel static hosting

Vercel publishes the static files generated in `dist/site` and proxies `/api/*` and `/media/*` through serverless functions to the Cloudflare Worker. Deploy the Worker with `npm run deploy`, then set `CLOUDFLARE_WORKER_URL` in the Vercel project to the Worker’s HTTPS origin (for example, `https://threepees-store.<account-subdomain>.workers.dev`). The Worker still requires its D1 database and migrations. Do not put the Cloudflare API token in the repository or share it in chat.

Orders currently use manually verified bank transfers; Paystack checkout is disabled. A successful order request reserves stock and displays the bank transfer details for manual payment confirmation.

### Store admin and catalogue launch

The admin portal at `/admin.html` only authorizes the configured owner identity. `backend/auth-config.js` contains the SHA-256 hash of the normalized owner email, not the email itself. If the owner account changes, update the hash before deploying. Only deploy behind the trusted Sites identity integration; a public proxy must not allow visitors to forge the `oai-authenticated-user-*` headers.

Migration `0006_catalogue_live_stock.sql` publishes the 33 approved product variants with the owner-requested initial quantity of 5 each. The admin editor also defaults newly created products to 5 units; review inventory in the dashboard and adjust it as stock changes. Legacy illustrative entries are not included in this launch migration.

WhatsApp quote links prepare a message for the basket, product, or business quote form. Set `WHATSAPP_BUSINESS_NUMBER` near the top of `js/app.js` to the verified business number in international digits, without `+`, to route directly to the business. Until then, WhatsApp opens its recipient picker with the message prefilled.

## Testing and Building

Run automated tests:
```sh
npm test
```

Build the deployment Worker package:
```sh
npm run build
```
