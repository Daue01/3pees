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

For a Cloudflare deployment, build first, then run the D1 migration and secret commands from `dist/server`:

```sh
wrangler d1 migrations apply threepees-store --remote
wrangler secret put PAYSTACK_PUBLIC_KEY
wrangler secret put PAYSTACK_SECRET_KEY
```

Configure the Paystack dashboard webhook to call `https://your-domain.example/api/payments/paystack/webhook`. The endpoint must be reachable by Paystack without a visitor login. Set PAYSTACK_WEBHOOK_SECRET when using Paystack’s timestamped signing header. Checkout uses InlineJS v2 with the public key and a server-issued order reference. Never add a Paystack secret key to browser JavaScript or commit it to this repository.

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
