# itoya — Handmade Crochet & Gift Boutique

*A little magic, made by hand.*

## Features Implemented
- **Bilingual Storefront (English & বাংলা)**: Toggle anytime from the announcement bar. All prices use Bangladeshi Taka (`৳`) with `tabular-nums`.
- **Catalog & Collections**: Flower Bouquets (*Bloom Garden*), Keychains & Charms (*Tiny Treasures*), Amigurumi (*Heritage Tales*), and Wearables & Pouches (*Gift Atelier*).
- **Honest Fulfilment & Stock Rules**:
  - `stock` (Ready to ship, `1–2 days`)
  - `made_to_order` (`3–5 days` / `7–10 days`)
  - `hybrid` (Shows *Ready to ship* while stock exists, automatically switches to *Made to order* once stock reaches `0`).
  - Transactional stock deduction with row-level `FOR UPDATE` locks in PostgreSQL.
- **Checkout & Local Payments**:
  - Delivery zones from `store_settings` (`Inside Dhaka ৳70`, `Outside Dhaka ৳130`), plus signature gift wrapping (`+৳120`).
  - Made-to-order orders enforce an advance payment (default `50%`, editable in Admin Settings) via **bKash**, **Nagad**, or **Visa / Mastercard**; ready-stock-only orders support **Cash on Delivery** with a 4-digit SMS verification step.
  - Gateway integration behind `PaymentProvider` (`src/server/providers/payment.ts`) with SSLCommerz live/sandbox API support, HMAC-SHA256 signed verification, and idempotent callback settlement.
- **Steadfast Courier & Order Tracking**:
  - Courier integration behind `CourierProvider` (`src/server/providers/courier.ts`). Moving an order to `Handed to courier` in `/admin` automatically creates a consignment and stores `consignmentId` & `trackingCode`.
  - Customers track orders on `/track-order` using order number + 11-digit BD mobile number.
- **Owner Studio Admin (`/admin`)**:
  - Protected by Firebase Google Sign-In (`owner` role for `OWNER_EMAIL` / initial studio email).
  - Manage orders, trigger courier dispatch, print packing slips & gift cards, edit/create products & adjust stock, review custom-order requests, and configure delivery/advance settings.

## Placeholder Seed Data Notice
Initial seeded products (*Pastel Tulip Bouquet ৳1,250*, *Jamdani Motif Pouch ৳980*, *Clover Bunny Plush ৳1,350*, etc.) are marked `isPlaceholderSeed: true` and can be edited or replaced directly in `/admin`.

## Environment Setup
Copy `.env.example` values into your environment / AI Studio Secrets:
- `OWNER_EMAIL` — Google account email granted owner access to `/admin`
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_SANDBOX`, `PAYMENT_WEBHOOK_SECRET`
- `STEADFAST_API_KEY`, `STEADFAST_SECRET_KEY`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `BD_SMS_API_KEY`, `BD_SMS_SENDER_ID`

## Scripts
- `npm run dev` — Run Express + Vite dev server on port 3000
- `npm run build` — Build frontend bundle
- `npm start` — Start production Express server
- `npm run lint` — TypeScript typecheck
- `npm test` — Run Vitest unit tests
