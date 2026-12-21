# Stepon Sports

A private ecommerce demo for Stepon Sports in Kegalle. The React and TypeScript storefront and admin use an Express API, SQLite, and local photo storage. No external service is needed to run the demo.

## Run locally

Requires Node.js 24 and npm.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Open [the storefront](http://localhost:3000) or [the admin sign-in](http://localhost:3000/admin). The database is migrated and seeded on first start. It persists in `data/stepon.sqlite`. Start a built copy with `npm run build` followed by `npm start`. Both start modes listen on the local computer by default.

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in the private `.env`, then run `npm run admin:setup`. Remove those two values after setup. Run the same command to reset that account's password. There are no packaged administrator credentials.

## Try the store

- Browse the six hero slides, 16 sports, suggested brand listings and 17 generic sample products. Try searches for `racket` and `DEMO-001`, or filter by sport, brand, price, option and stock.
- Pick a variant, add it to the kit, then apply `DEMO10` to a sample order over Rs. 1,000.00. Practice Shuttlecock demonstrates the out-of-stock inquiry flow.
- Checkout stores a pending order request with its own reference and a private guest tracking key. It reserves the chosen stock and keeps an item, quantity and price snapshot. Admin cancellation restores stock once.
- Cart and checkout WhatsApp actions show the exact message before the customer opens a `wa.me` link. Cart inquiries can omit all personal details. A cart inquiry does not reserve inventory or create an order. A placed checkout has a persisted order and can be shared from its confirmation. The copy button supports manual pasting.
- Cash on Delivery is available for demo order intake. Bank Transfer is configurable once the owner supplies instructions. Visa/Mastercard, PayHere, WEBXPAY, Koko and Mintpay remain unavailable until integrated. Delivery starts with a manual quote and can be configured as fixed, per district, or with an optional free-delivery threshold.

## Manage the catalogue

In `/admin`, create and edit products, nested categories, suggested brands, photos, hero slides, site copy, guides, policies, promo codes, shipping, payments, and homepage section order and visibility. The dashboard includes low stock, paid sales, customer history, moderation, and contact, team and back-in-stock inquiries. Order and payment status are managed separately.

Use Products → Import CSV to download the [starter catalogue](public/catalogue-template.csv). Export the current catalogue for additional examples. IDs update matching records. SKU and slug must be unique. Category and brand fields contain their existing record IDs. Price and optional sale price are in LKR. Publish and demo fields accept `true` or `false`. Variants and images are JSON arrays in quoted CSV cells. A variant has `id`, `label`, `stock` and an optional `priceAdjustment`. An image has a local `url` and `alt`. Import validates every row before writing any changes.

Upload actual JPEG, PNG, WebP or AVIF photographs under 8 MB. Record their source and confirm publication rights. Uploads are decoded, resized and stored in `public/media/uploads/`. Built-in photo origins and terms are documented in [ASSET_CREDITS.md](ASSET_CREDITS.md). The storefront credits page includes newly uploaded photos. Editable logo and favicon assets are in `public`.

## Verify

```powershell
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

API tests run in a temporary database. Playwright starts a separate local app and provisions a temporary test administrator. Set `PLAYWRIGHT_EXECUTABLE_PATH` to use an existing Chromium install. Browser tests cover desktop and mobile rendering, search and filtering, product options, persistent cart and wishlist, coupon totals, checkout, WhatsApp encoding, admin sign-in, photo upload and order management. They verify WhatsApp links without sending to the shop. Test screenshots are written to `docs/screenshots/`.

## Before public launch

Confirm live catalogue, stock, prices, exact product photos, store address spelling, phone and WhatsApp ownership, storefront photo rights, tagline, approved policies, online domain, merchant accounts, and delivery and payment terms. Set `hideDemo` before disabling demo mode. Suggested brand listings may be hidden or confirmed individually. Social links appear only once supplied.

Use HTTPS with secure session cookies, a stable session secret, and a durable volume. Back up the SQLite database and uploads together. Set `PUBLIC_URL` to the actual origin for same-origin request checks. If deploying behind a trusted TLS proxy, configure Express proxy trust for that topology. Local storage can later be replaced with durable object storage, preserving media credits.

The future adapter interface is in [server/payments.mjs](server/payments.mjs). A real integration needs official test and production credentials supplied out of band, a server-side hosted checkout, verified webhooks, amount and currency matching, and idempotent event records. Provider secrets belong in the hosting environment. Browser redirects and WhatsApp clicks do not change payment state. Email and SMS notifications require an owner-approved provider and remain disabled.
