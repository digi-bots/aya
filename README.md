# AYAᴎ Luxury Blazer Store

A responsive React + Vite storefront with Firebase Authentication and Realtime Database. Deployable on Vercel and GitHub.

## Included
- Editorial luxury storefront, responsive mobile layout and product collection
- Product quick view, size/colour selection, cart and cash-on-delivery checkout
- Firebase Email/Password customer registration and sign-in, including full name, password confirmation and account switching
- Firebase order creation and live admin order feed
- Admin dashboard: overview, order status updates, product create/edit, announcement bar
- Firebase Realtime Database security rules
- Integration-ready seams for payment gateways and courier APIs

## 1. Run locally
```bash
npm install
cp .env.example .env
npm run dev
```
Fill `.env` with your Firebase Web App configuration. Restart Vite after changing env values.

## 2. Firebase setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its config into `.env` (all `VITE_` variables).
3. Enable **Authentication → Sign-in method → Email/Password**. This is required for both customer registration and sign-in.
4. Customers can select **Account → Create Account**, enter their name, email and password, then create an account. They are signed in automatically after successful registration. The password must contain at least 6 characters; the confirmation field must match.
5. Add your deployed Vercel domain under **Authentication → Settings → Authorized domains** if it is not already listed.
6. Create **Realtime Database**. Select the database region and copy its URL into `VITE_FIREBASE_DATABASE_URL`.
7. In Realtime Database → Rules, paste `database.rules.json` and publish.
8. In Authentication → Users, create the administrator account using your approved administrator email.
9. Copy that user's **UID**. In Realtime Database → Data, add:
   ```json
   {
     "admins": {
       "PASTE_ADMIN_UID_HERE": true
     }
   }
   ```
   The `admins` path is intentionally write-locked in the rules. Only a project owner should assign admin UIDs from the Firebase console.
10. The `/my-adminpanel` route verifies the signed-in UID against this allowlist. Admin registration is intentionally disabled; create administrator accounts only in Firebase Authentication and grant access manually from Firebase Console.

### Seed products
The site uses local demo products until the `products` node contains records. To publish them, add a `products` node in RTDB using this structure:
```json
{
  "aya-noir": {
    "name": "The Noir Blazer",
    "category": "FORMAL",
    "price": 6490,
    "oldPrice": 7990,
    "tag": "BESTSELLER",
    "description": "A sharp, single-breasted silhouette.",
    "image": "https://example.com/noir.jpg",
    "sizes": ["S", "M", "L", "XL"],
    "colors": ["Black", "Charcoal"]
  }
}
```
Admin product editor can add and update products after the first admin account is configured.

## 3. Vercel deployment
1. Push this project to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In Vercel → Project → Settings → Environment Variables, add every variable from `.env.example`.
5. Deploy (or redeploy after adding environment variables).
6. Add your production domain in Firebase Authentication → Settings → Authorized domains.

## 4. GitHub commands
```bash
git init
git add .
git commit -m "Initial AYA blazer store"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/aya-blazer-store.git
git push -u origin main
```

## Important security and production notes
- Firebase web config is public by design. Never put Firebase service-account JSON, private API keys, payment secrets, or courier credentials in `VITE_*` variables.
- The admin role is granted by manually adding a UID to `admins` in Firebase Console. Do not allow clients to write this node.
- Customers must sign in before placing an order. Orders are stored with the signed-in UID and are readable by that customer and admins. This starter currently does not include a customer order-history screen.
- The order total is calculated in the browser in this starter. Before taking real payments, move price/tax/shipping calculation and order validation to a trusted backend (for example Firebase Cloud Functions, Cloud Run, or a secure API). Do not trust client-submitted prices.
- Payment gateway and courier APIs are placeholders only; no real provider is connected. Add provider secrets server-side, never in the browser.
- Before launch, add privacy policy, terms, return/refund policy, verified business contact details, real product photography, image optimization, spam/rate limiting, server-side order validation and transactional email/SMS.
- The external Unsplash images are visual placeholders. Replace with licensed AYAᴎ product imagery.

## Troubleshooting
- Blank Firebase-backed features: verify all environment variables and restart/redeploy.
- `PERMISSION_DENIED`: check published rules, signed-in admin UID under `admins`, and database URL.
- Admin access denied: confirm the signed-in user UID has `admins/{uid}: true` and the authenticated user can read their own allowlist child under the deployed database rules.
- Firebase `auth/unauthorized-domain`: add the Vercel domain to Firebase Authorized domains.

## Suggested next production phase
Add trusted server-side order validation, customer order tracking, image uploads, inventory reservation, coupons/Spin & Win, payment gateway adapters and courier adapters.


## AYAᴎ storefront updates (December 2026)
- Customer access is visible in the header as **Account**. The account dialog has visible **Sign In** and **Create Account** tabs. Registration collects full name, email, password and password confirmation, then signs the customer in automatically.
- Stock Cleanance Offer banner includes a countdown, claim action, offer tags and the `AYA-CLEAR` code. A signed-in customer can claim once; the 10% discount is applied to their next order and the claim is marked redeemed.
- Customer guide covers registration, login, ordering and offer claiming.
- Product quick view includes a draggable 3D-style dummy preview. For true 360-degree frame rotation, add an `images360` array of ordered image URLs to each product in Realtime Database (24 or 36 angle images recommended). If `images360` is absent, the preview uses a perspective tilt effect and clearly identifies itself as a demo.
- Admin dashboard is available at `/my-adminpanel` (for example `https://aya-green.vercel.app/my-adminpanel`). The Vercel rewrite sends this path to the SPA; Firebase admin UID/email checks still control access.
- SVG favicon is at `public/favicon.svg`.

### Database rules update
Publish the included `database.rules.json` to Firebase Realtime Database. The `claims/{uid}` branch only allows the signed-in owner to read/write their own claim record (or an admin to read). Keep the `admins/{uid}: true` allowlist managed manually in Firebase Console.

### Important production note
The countdown currently runs as a storefront demo timer and resets when the page is reloaded. Before a real campaign, store an admin-configurable `offerEndsAt` timestamp in `settings` and enforce the offer expiry and discount on a trusted backend, not only in browser code. Likewise, calculate product prices and discounts from trusted database/server data before taking real payments.

## UI refinement update
- Added a mobile-first responsive refinement layer for the storefront, product detail view, account dialogs, cart, checkout and admin workspace.
- Improved keyboard focus visibility, Escape-to-close behavior, modal scroll handling, reduced-motion support and mobile navigation controls.
- Admin order records are now subscribed only for the configured admin account, avoiding unnecessary customer-side reads of the private orders collection.
- Checkout order totals now persist the delivery fee in the saved order total.
- Empty cart, order and product states are now displayed explicitly.

Before deploying, run `npm install` and `npm run build` locally. Keep your existing `.env` file and configure the same `VITE_` variables in Vercel.

## Live activity, reviews, order tracking and payments

### Demo activity popups
The storefront rotates clearly labelled **DEMO ACTIVITY · NOT A REAL ORDER** examples. These are static sample events for preview only. They are not written to Firebase and must not be presented as real customer purchases. Actual order records are stored separately and visible to the customer who placed the order and the admin.

### Customer reviews
Reviews are loaded from Realtime Database at `reviews/`. The storefront slider auto-advances and also supports previous/next and dot navigation. Admins can create, edit and remove reviews from the **Reviews** admin tab. Only publish genuine customer feedback. Mark **Verified purchase** only after independently confirming the order.

Example review record:

```json
{
  "name": "Customer display name",
  "product": "Signature Blazer",
  "rating": 5,
  "text": "The fit and finish were excellent.",
  "verified": true,
  "visible": true
}
```

### Order, payment and delivery statuses
Each order has separate fields for:
- Order status: Pending, Confirmed, Processing, Shipped, Delivered, Cancelled.
- Payment status: Unpaid, Under review, Verified, Rejected, Initiated, Paid, and gateway error/configuration states.
- Delivery status: Order placed, Confirmed, Preparing, Packed, Handed to courier, In transit, Out for delivery, Delivered, Delivery failed, Returned.
- Transaction ID and courier tracking number.

Customers see their own orders in **Account → My orders**. Admins can update order, payment and delivery statuses in the Orders tab. User-facing order copies are stored at `userOrders/{uid}/{orderId}` so customer reads do not require public access to the complete orders collection.

### Manual payment collection
Open **Admin → Payments** and choose Manual or Both. Enable the methods you accept and enter the receiving numbers for bKash, Nagad or Rocket. Customers can submit the transaction ID at checkout. These transactions remain **Under review** until an admin verifies or rejects them. The system does not automatically verify a manual transfer from its transaction reference alone.

### Automatic payment API integration
Choose API or Both, enable the API endpoint and enter your HTTPS server endpoint. The browser sends a Firebase ID token and an order/payment request. The server must:
1. Verify the Firebase ID token and confirm the order belongs to that UID.
2. Recalculate the payable amount from trusted product/order data, not the browser amount.
3. Create a payment session using provider credentials stored only as server/Cloudflare Worker secrets.
4. Return JSON containing `checkoutUrl` for redirect.
5. Verify the provider's signed webhook on the server and update both `orders/{orderId}` and `userOrders/{uid}/{orderId}` payment status.
6. Make webhook handling idempotent and validate amount, currency, order ID and provider transaction ID.

The frontend contains the generic API handoff only. It is **not a live payment-provider integration** until a provider-specific server endpoint and signed webhook have been implemented and tested. Do not put merchant secrets or API secret keys in Vite `VITE_` variables or browser code. Never mark an API payment as Paid based only on a redirect or a browser response.

### Database rules
Publish the updated `database.rules.json` in Firebase Realtime Database → Rules. The rules allow public read-only access to approved review records and settings, admin access to all orders, owner-only reads of each user's order mirror, and admin-only review/payment configuration writes. Review these rules against your actual admin UID setup before production launch.

### Delivery API integration
Delivery status can currently be updated manually by the admin, including courier tracking number. A live courier status API is not connected yet. Connect a server-side courier adapter/webhook before describing courier events as automatically synchronized.

### Automatic payment provider setup in Admin
Open **Admin → Payments → Automatic API gateway setup**. Select **TZPayWay**, **DogPay**, or **Other / future provider**, choose Sandbox or Production, enter the AYA Worker create-payment endpoint, and save. The panel displays provider-specific documentation links and the webhook URL route contract to register in the provider dashboard.

**TZPayWay facts from its published developer docs:** API requests use `https://tzpayway.com/api/v1` and the `X-API-KEY` header. Create a payment with `POST /payment/create`; the documented response includes a `payment_url`. Webhook notifications are sent to the configured webhook URL and use the merchant Secret Key for verification/decryption. Official docs: https://www.tzpayway.com/api-docs/overview and https://www.tzpayway.com/api-docs/webhooks.

**DogPay facts from its published developer docs:** production API host is `https://api.dogpay.com`; sandbox API host is `https://sandbox-api-v2.dogpay.com`. Authentication exchanges `appid` and `secret` for a Bearer token using the client-credentials flow. Webhook requests are HTTPS POST and the `wh-signature` is HMAC-SHA512 over the unmodified raw request body, using the ApiKey as the HMAC key. Handle `pay.transaction.update` as the authoritative order update event and use `event_id` / `idNo` for idempotency. Official docs: https://docs.dogpay.com/docs/authentication-overview, https://docs.dogpay.com/docs/environments-hosts, https://docs.dogpay.com/docs/webhook-integration and https://docs.dogpay.com/docs/pay-order-transactions.

**Important implementation boundary:** This UI adds provider selection, environment selection, documented setup instructions and webhook route guidance. It does not by itself deploy the Cloudflare Worker adapter or make either provider live. The Worker must implement each provider's actual create-payment request/response mapping, verify callbacks, validate trusted order totals and update both `orders/{orderId}` and `userOrders/{uid}/{orderId}`. Normalize successful provider responses to `{ "checkoutUrl": "https://..." }` for the current storefront handoff. The displayed webhook route is a route contract, not proof that a webhook handler is already deployed. Keep all API keys/secrets in Cloudflare Worker Secrets; never save them in Firebase RTDB or browser environment variables. Do not enable Production until sandbox checkout and webhook verification have passed.

## AYAᴎ Commerce Suite additions

The current package adds the following storefront/admin foundations:

- **Exit-intent popup:** admin-configurable enable state, any-page/cart-only/selected-product targeting mode, session or 24-hour cookie frequency, title/message/CTA and popup dimensions. Desktop pointer-exit detection only; browsers do not reliably expose window-close events.
- **Flash-sale strip:** admin-controlled title, message and end timestamp.
- **Coupon configuration:** admin-managed code list; submitted coupon code is attached to the order for trusted-server validation. The browser does not apply a coupon discount or establish eligibility.
- **Spin & Win:** UI calls a configured secure API endpoint. The endpoint must authenticate Firebase ID tokens, enforce one-spin limits, select the reward server-side, persist claims and return a verified reward. No client-side random reward or self-issued discount is used.
- **Wishlist:** customer-owned RTDB records at `wishlists/{uid}/{productId}`. The cart is also persisted in the browser to support returning-session recovery.
- **Customer account additions:** wishlist list, loyalty points/VIP tier display, referral-code link and review submission queue.
- **360° product images:** Product Admin accepts ordered `images360` URLs (one per line). True rotation requires a set of real angle images, ideally 24–36 frames. Without them the product viewer remains a demo tilt preview.
- **Size guide and custom order notes:** size guide is editable in Marketing; product custom-fit notes are stored with the order item.
- **Reviews:** customers submit to `reviewSubmissions/{uid}/{reviewId}`. Admin approves or rejects; only approved entries are published to `reviews/`.
- **Analytics:** order counts, open orders, verified revenue and top ordered products. Conversion analytics require a consent-aware visitor/session analytics service and are not fabricated from order records.
- **Email + Telegram notification integration:** order-created events are sent to the configured secure notification endpoint. SMTP/provider credentials and Telegram bot tokens must be stored as server secrets. This package does not include a deployed notification worker or email provider.
- **Loyalty/referral integration seam:** order-created events can be sent to the configured rewards endpoint. Points, referral attribution, VIP upgrades and redemption must be calculated and written by a trusted server, not by browser code.
- **Security and audit:** RTDB rules add owner-scoped wishlist/review access and admin-only reward/audit records. Admin order and marketing updates create audit log entries.
- **Backup export:** Marketing includes a JSON export of the data already loaded in the current admin session. This is not a full database backup and does not replace Firebase scheduled exports or a tested restore process.

### Required Firebase Rules deployment

Publish the updated root `database.rules.json` in Firebase Realtime Database → Rules. Confirm your administrator UID remains allowlisted at `admins/{uid}: true`. The admin route checks the signed-in UID against `admins/{uid}`. Database rules and trusted Worker authorization remain the data security boundary.

### Required server endpoints before enabling production rewards/notifications

Configure these endpoints in Admin → Marketing only after deploying and testing the corresponding server implementation:

- Spin endpoint: accepts a Firebase ID token and an idempotency key; enforces account/session eligibility, selects a reward server-side, persists the claim, and returns `{ "reward": "...", "couponCode": "..." }`.
- Notification endpoint: verifies the Firebase ID token and order ownership/admin context, loads trusted order data, sends the enabled email/Telegram events, rate-limits requests and records delivery status. Keep SMTP/API keys and Telegram bot token in server secrets.
- Rewards endpoint: validates order status and payment state before issuing loyalty points, changing VIP tier or awarding referral credit. Make all operations idempotent and prevent self-referrals and duplicate claims.
- Order/coupon/payment validation: recalculate item prices, stock, shipping and coupon eligibility from trusted data before accepting payment. Never trust browser-supplied totals or discount amounts.

The endpoint fields are integration points, not proof that a worker/function has been deployed. Do not enable production rewards or payment claims until server verification, abuse controls and webhook tests pass.

### Production limitations to resolve

This archive does not deploy server-side functions, email delivery, Telegram bot delivery, live spin/reward logic, loyalty/referral ledger processing, full database backup/restore, or a production payment webhook. These require provider credentials and a trusted server runtime. The existing payment API setup remains a generic handoff and must not be described as a live provider integration until its create-payment adapter and signed webhook are implemented and tested.


## v1.2.0 commerce suite additions

This revision extends the existing AYAᴎ package with authenticated cloud cart sync and scheduled abandoned-cart recovery email (Cloudflare Cron), product comparison (up to four), recently viewed products, category-based recommendations, stock-alert subscriptions, saved customer default address, product stock editing, CSV order export, expanded flash-sale scheduling/targeting metadata, weighted Spin & Win rewards, structured coupon definitions, SEO/social metadata, sitemap/robots and baseline Vercel security headers.

### Cloudflare Worker starter

The `cloudflare-worker/` folder contains a Worker implementation and deployment guide for `/aya/spin`, `/aya/notify`, `/aya/rewards`, `/aya/restock-notify`, plus a 15-minute Cron Trigger for abandoned-cart recovery emails. Configure the Worker secrets exactly as described in `cloudflare-worker/README.md`, then enter the corresponding endpoint URLs in Admin → Marketing. The Worker uses Firebase Authentication token lookup and Firebase service-account access to read/write trusted RTDB records. Email uses Resend; Telegram notifications use a bot token and admin chat ID.

### Important production boundary

The v1.2.0 package is an expanded implementation and integration starter, not a claim that every external service is already live. The current browser checkout still creates legacy RTDB order records and calculates a display total in the client. Before real payment collection, implement a trusted order-create/quote endpoint, coupon usage reservation, inventory transactions and provider-specific signed webhooks, then remove customer write access to authoritative order/payment/reward data. See `docs/production-readiness.md`. Do not treat client-side totals, claims, redirects or order form submissions as payment verification.

### Additional feature configuration

- Spin rewards: one per line in `LABEL|WEIGHT|TYPE|VALUE` format. Weight is used by the Worker when selecting a reward.
- Coupons: one per line in `CODE|PERCENT|VALUE|MAX_USES|PRODUCT_IDS` format. This is stored configuration until the secure quote/order service is connected.
- Flash Sale: configure start/end time, discount percentage and eligible product IDs. The storefront displays the campaign strip during its schedule; actual product price changes must be enforced by the trusted order service.
- Back-in-stock: add stock to each product in Product Admin. A transition from zero stock to positive stock calls the configured restock endpoint.
- Comparison and recently viewed data are stored in the current browser; wishlists and addresses are stored under the authenticated Firebase UID.

### Validation status

The source passed JSX parse, Worker syntax, JSON and CSS structural checks. Dependency installation timed out in the build environment, so a full Vite production build and live browser test remain outstanding.


## Admin Feature Control Center (v1.3)

Open `/my-adminpanel`, sign in with the configured admin account, then choose **Features**. The Feature Control Center groups storefront capabilities by category and provides an ON/OFF switch, a short explanation, and dependency notes. Changes are saved under `settings/commerce/features` when you select **Save all feature controls** (the full commerce settings object is saved together). Turning a feature OFF hides or disables its supported storefront entry point; it does not delete customer records, orders, reviews, or historical data.

### Feature controls included
- Wishlist, product comparison, recently viewed, recommendations, customer reviews.
- Back-in-stock alerts, flash sale banner, exit-intent popup, Spin & Win.
- Referral, loyalty points, VIP membership, activity toast.
- Size guide, custom-order notes, 360-degree viewer.
- Customer accounts, order tracking, email notifications, Telegram notifications.

### Admin operating instructions
1. Open the **Features** tab and filter by category if needed.
2. Switch the desired feature ON or OFF.
3. Read the note under the feature before enabling it. Some features need a deployed Cloudflare Worker, configured endpoint, Firebase rules, provider credentials, or real product images.
4. Press **Save all feature controls** after making changes.
5. Refresh the storefront and test the affected customer journey.
6. To edit content or values, use the related **Marketing**, **Payments**, **Products**, **Reviews**, or **Settings** tab. For example, campaign dates and copy are in Marketing; payment methods and receiving numbers are in Payments; product price, stock, sizes and image URLs are in Products.

**Important limitation:** These controls manage the frontend availability and presentation of supported features. They do not automatically provision external integrations or make an insecure checkout secure. Live coupon validation, server-side pricing/stock reservation, signed payment webhooks, courier integration, and full backup/restore still require the production work described in `docs/production-readiness.md`. Email and Telegram toggles require the Worker and secrets to be configured; the browser must never hold provider secrets.


## v1.4 secure checkout deployment

1. Deploy `cloudflare-worker/worker.js` as your Cloudflare Worker.
2. Configure Worker variables: `FIREBASE_WEB_API_KEY`, `FIREBASE_DATABASE_URL`, `ALLOWED_ORIGIN=https://aya-green.vercel.app`, `STORE_URL=https://aya-green.vercel.app`.
3. Configure Worker Secrets: `FIREBASE_SERVICE_ACCOUNT_JSON`. Add `RESEND_API_KEY`, `EMAIL_FROM`, `TELEGRAM_BOT_TOKEN`, and `TELEGRAM_ADMIN_CHAT_ID` only if those notification channels are used.
4. In Vercel Project → Settings → Environment Variables, add `VITE_COMMERCE_API_URL` with the deployed Worker base URL, then redeploy. Add the same variable to your local `.env`. Preserve your existing Firebase `VITE_*` values.
5. Import `database.rules.json` into Firebase Realtime Database Rules and publish. Ensure the admin UID is present at `admins/{uid}: true`.
6. In Admin → Products, set an accurate integer stock count for every product. Secure checkout intentionally rejects products without a valid stock count.
7. Test a COD order and a manual bKash/Nagad/Rocket order using a test account. Confirm stock decrement, final server-calculated total, customer order history, admin order list and audit trail.

Automatic gateway checkout is disabled in this release until the exact payment provider adapter and signed webhook are implemented. Never treat a transaction ID or browser redirect as proof of payment. See `docs/production-readiness.md` and `cloudflare-worker/README.md`.

## v1.5.0 storefront and admin experience
- `/my-adminpanel` uses a dedicated sign-in screen with no Create Account action. The authenticated Firebase UID must read `admins/{uid}` as `true` before the command centre is rendered.
- Admin overview shows a real-time order pulse from the protected `orders` node. Verified sales count only `paymentStatus` values `Verified` and `Paid`; gross order value is not presented as settled revenue.
- New Customer Directory and Inventory tabs derive their data from recorded orders and product records.
- Admin → Settings manages the slim announcement ticker, noticeboard, hero/story/closing copy, hero image URL, support contact, and social profile URLs.
- Admin → Features includes toggles for noticeboard, notification centre, social sharing, floating offer, app install option, and trust footer.
- The notice icon opens the in-site noticeboard and account updates. Browser push notifications are not configured by this release.
- PWA manifest and service worker support installability. Browser install prompts are platform-dependent; this is not a native app-store package.
- No fake customer counts, fake completed orders, or fake sales are shown as real business metrics.
