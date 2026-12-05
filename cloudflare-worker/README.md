# AYAᴎ Cloudflare Commerce Worker

This Worker provides authenticated secure order creation with server-side price/coupon calculation and conditional stock reservation, plus Spin & Win, order notifications, paid-order loyalty/referral awards, back-in-stock email notifications, and scheduled abandoned-cart recovery email. It uses Firebase Authentication token lookup and a Firebase service-account OAuth token for privileged Realtime Database access.

## 1. Create the Worker

1. Create a Cloudflare Worker named `aya-commerce-api`.
2. Upload `worker.js` as the Worker entry point or deploy it with Wrangler.
3. Copy `wrangler.toml.example` to `wrangler.toml` and replace the RTDB URL, Firebase web API key, and allowed production origin.
4. Set these as **Worker Secrets**, not plain Vercel variables:
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: complete service-account JSON for the same Firebase project. Use a dedicated service account with only the required Firebase Database access where possible.
   - `RESEND_API_KEY`: Resend API key.
   - `EMAIL_FROM`: verified sender, e.g. `AYA Atelier <orders@your-verified-domain>`.
   - `TELEGRAM_BOT_TOKEN`: Telegram bot token.
   - `TELEGRAM_ADMIN_CHAT_ID`: private admin chat ID.
5. Set `FIREBASE_WEB_API_KEY`, `FIREBASE_DATABASE_URL`, `ALLOWED_ORIGIN`, and `STORE_URL` as Worker variables.
6. Deploy, then check `GET /health`.

## 2. Configure the storefront

Set `VITE_COMMERCE_API_URL=https://YOUR-WORKER.workers.dev` in the Vercel Production environment and the local `.env`. Redeploy the Vite app after changing it. This enables `POST /aya/orders/create`.

In Admin → Marketing:

- Spin endpoint: `https://YOUR-WORKER.workers.dev/aya/spin`
- Notification endpoint: `https://YOUR-WORKER.workers.dev/aya/notify`
- Rewards endpoint: `https://YOUR-WORKER.workers.dev/aya/rewards`
- Back-in-stock endpoint: `https://YOUR-WORKER.workers.dev/aya/restock-notify`

Enable Email and Telegram only after the provider secrets are configured and test messages are received.

## 3. Supported routes

- `POST /aya/orders/create`: requires Firebase ID token and `Idempotency-Key`; recalculates product prices, scheduled flash-sale discount, coupon discount, delivery charge and stock on the server. It reserves stock with Firebase RTDB ETag compare-and-swap, then creates the order and customer mirror. Inventory counts must be configured for every product. Manual wallet payments remain `Under review`; this route never marks them paid.
- `POST /aya/spin`: one server-selected reward claim per Firebase UID. Rewards may be strings or objects with `label`, `weight`, `type`, and `value`.
- `POST /aya/notify`: verifies the caller and order ownership/admin status, loads order data from RTDB, and sends the requested channels. Delivery is idempotent by order/event.
- `POST /aya/rewards`: awards points only after the user's order mirror is marked `Paid` or `Verified`; uses an idempotent ledger. Referral credit is issued only when a valid `referralCodes/{code}` mapping exists and the referrer differs from the buyer.
- `POST /aya/restock-notify`: admin-only; sends email to subscribed users when the product has positive stock, then marks subscriptions notified.
- Scheduled cron (every 15 minutes): scans signed-in customer carts, sends one recovery email after one hour of inactivity, and applies a 24-hour per-customer cooldown. This requires the configured Cloudflare Cron Trigger and a verified email sender.

## 4. Important boundaries

This Worker does **not** implement provider-specific payment session adapters or signed payment webhooks, full Firebase backup/restore, courier adapters, durable cross-route rate limiting, or multi-admin role management. The storefront now fails closed if the Worker URL is missing and does not expose the generic unverified gateway handoff. Manual transfer and COD orders can be created; manual transfers remain under review until an admin verifies them. Do not enable automatic online payment until the chosen provider adapter and signature-verified webhook are implemented and tested.

## 5. Security checklist

- Restrict `ALLOWED_ORIGIN` to the exact production origin(s).
- Keep service-account JSON, Resend key, Telegram bot token and provider credentials in Worker Secrets only.
- Enable Cloudflare WAF/rate limiting for `/aya/*`; this starter does not include a durable rate-limit binding.
- Limit Worker request size and monitor error logs.
- Keep admin UID allowlisting in RTDB at `admins/{uid}: true`.
- Use a separate Firebase service account and rotate it if exposed.
- Test with a non-admin account and a second customer account before production.
