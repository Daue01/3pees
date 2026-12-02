# 3PeEs Foods: storefront and administration

HTML, CSS and JavaScript storefront with a Cloudflare Worker backend, D1 database and R2 image library. The homepage retains the supplied Canva design direction.

## Store owner

Visit `/admin.html` and sign in with the existing Site owner's ChatGPT account. All admin APIs authorize the owner server-side using trusted Sites identity headers. A new account cannot gain admin access from a browser setting or an editable request body. Existing Site visitor access is preserved.

The initial catalogue is empty. Use **Import examples as drafts** to copy the previous 16 illustrative entries into the database. Confirm prices, ingredients, images and stock before publishing. Drafts and archived products are excluded from the storefront. The public shop reads live products from the database; it does not fall back to publishing sample content if loading fails.

Products: create/edit, set stock and price, draft/publish/archive/delete. Products referenced by orders cannot be deleted. Image library: upload JPG/PNG/WebP up to 5 MB, edit alt text, draft/publish and delete. New uploads are private drafts. Used images cannot be deleted; images used by published products cannot be made private.

Orders: customer checkout submits an unpaid request with validated customer details. The server calculates prices, reserves stock transactionally and records order history. Owners can review contact/delivery details, record an offline payment reference, add delivery charges and move orders through received → confirmed → processing → dispatched → delivered. Carrier and tracking reference are required before dispatch. Unpaid cancellations before dispatch restore stock. Paid order cancellations/refunds are not supported by this dashboard. The order view shows the latest 200 orders; catalogue/media list limits are 1,000 each.

Tracking: `/track.html` accepts an order reference and a 256-bit private key. Confirmation links put the key in the URL fragment so it is not sent in the URL to server logs; the tracking page removes the fragment after reading it. Only a hash is stored in the database. Tracking responses exclude customer email, phone and address. Signed-in customers can also see their own recent order statuses. Tracking is based on store updates, not live GPS or an automatic courier integration. No email/SMS notifications are sent.

Paystack InlineJS v2 is integrated for online checkout. Client callbacks are not trusted: the server verifies the transaction reference, NGN amount and customer email before recording payment, and signed charge.success webhooks reconcile payment idempotently. Configure PAYSTACK_PUBLIC_KEY and PAYSTACK_SECRET_KEY as environment bindings; the secret key is server-side only. Set PAYSTACK_WEBHOOK_SECRET to validate the timestamped webhook signature. The public webhook endpoint is /api/payments/paystack/webhook. Quote/contact/newsletter preview forms remain local drafts, as labelled.

## Source and hosting

- `public/`: storefront, dashboard, tracking and local assets.
- `worker/`: server routing, API, admin authorization and sample import data.
- `drizzle/0000_store.sql`: immutable initial schema, indexes and stock triggers.
- `.openai/hosting.json`: Site identity plus `DB` and `BUCKET` logical bindings.
- `scripts/build.mjs`: dependency-free build; embeds static files in a Worker ESM.
- `tests/store.test.mjs`: Node 24 SQLite-backed tests of backend behaviour.

Run `npm test`, then `npm run build`. Native Sites deployment provisions D1/R2 and applies migrations. A standalone host must provide equivalent bindings, trusted identity headers and apply the migration before serving requests. Never expose this Worker behind a proxy that permits clients to spoof authenticated identity headers. `python -m http.server` only serves the UI files and does not run this backend.

`worker/auth-config.js` holds the SHA-256 hash of the authorized owner's normalized email. In the downloadable source it is replaced by a configuration placeholder. Set it for your deployment; do not trust arbitrary sign-in claims from your own reverse proxy. The Sites owner account is the sole administrator in this implementation. Staff roles and password recovery are managed outside this dashboard.

## Security and limits

Server-side authorization on each admin operation; same-origin/custom-header CSRF checks; parameterized SQL; bounded payloads; image MIME/signature checks; no SVG uploads; image size limits; limited request frequency; private/no-store API responses; output escaping; CSP and other HTTP headers; optimistic product/order edits; authoritative money calculations in kobo; idempotency keys; transactional order creation and stock rollback; audit records for admin changes. No secrets, API keys or customer records are included in the source archive.

The owner should publish verified business contact details and a formal retention policy, and establish backup, refunds and customer support processes before running the business at scale. Deleting images is irreversible. Keep tracking keys private. Delivery taxes/fees require business confirmation; the order records separate product subtotal and admin-entered delivery.

Tests cover admin/CSRF restrictions, draft import and visibility, stale edits, pricing/stock constraints, idempotency, stock rollback/cancellation, ownership and private tracking, fulfilment transitions, payment-reference validation, and image publishing/deletion protections. Browser-control tools are unavailable in the managed environment, so visual browser QA is unverified.

Deployment archives must include `.openai/hosting.json`, `dist/server/` and the root `drizzle/` directory including `meta/_journal.json`. The production schema was verified after deployment. Published uploads are included in the live gallery; draft uploads are excluded.

## Responsive readability update

All 17 page entrypoints load `public/responsive.css` last. This shared layer adds fluid headings, readable body text and form labels, mobile inputs at 16px, larger touch controls, wrapping product names, balanced grids, stacked narrow-screen forms and basket rows, growing gallery captions, and a vertical mobile tracking timeline. At narrow widths admin tables become labelled cards while retaining explicit table roles. `responsive.js` closes compact navigation on selection/Escape and supports keyboard focus.

Code-level checks cover the retained storefront and backend behaviour. Visual browser/device QA remains unverified because the managed browser-control tool is unavailable.

## Supplied sample range and product learning

Seven supplied samples are available as draft records: White Flour, White Garri, Dates, Zobo Leaves, Tigernuts, Popcorn Kernels, and Ofada Brown Rice. No prices or stock quantities were inferred. Existing entries are preserved by the repeatable owner-only **Add supplied samples** action. Review each pack, price, allergens, stock and photograph before publishing.

The homepage includes a BUA-inspired visual product explorer. `/our-products.html` lists the seven sample profiles; `/learn-product.html?id=…` explains uses, storage, pack information and useful cautions. Published matching catalogue images and product links appear automatically. In the absence of published imagery, clearly labelled photo placeholders are used. Inline chat pictures were visible but not accessible as files in the workspace, so they have not been recreated or substituted. Original photo and logo files are still needed.

## Direct product-profile photography

Visit `/admin.html#media` to upload an original image directly beside any of the seven supplied profiles. The control explicitly publishes the selected image and assigns it to the public learning profile, while preserving the catalogue product’s draft state, price and stock. Existing published library images can also be assigned. Removing a photo from a profile keeps its library copy. An assigned image cannot be deleted or drafted until detached. `drizzle/0001_range_images.sql` adds the mapping table without modifying the initial migration.

## Brand mark

The site uses `public/assets/threepees-logo.png` across the storefront header/footer, admin sidebar and order-tracking header. It is a transparent website-ready cleanup generated from the inline logo reference. Light backing in dark sections keeps its black lettering legible. Responsive dimensions preserve its aspect ratio on smaller screens.

## Latest downloadable handoff

The hosted `3pees-source.zip` was reorganized for an HTML-project handoff: root HTML pages; `css/`, `js/`, `images/`, `backend/`, `database/`, `tools/` and `tests/`. Files are formatted for readability, paths are updated, and generated output/duplicate source directories are omitted. The packaged version was tested and builds separately from this original hosting checkout.
