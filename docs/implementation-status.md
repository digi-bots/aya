# AYAᴎ implementation status · v1.4.0

## Added in this source package

- Existing React/Vite storefront, Firebase Authentication, cart, checkout, order views, product editor and admin dashboard retained.
- Admin-managed desktop exit-intent popup with any-page/cart/product targeting, session/cookie frequency and width/height.
- Persistent browser cart plus authenticated RTDB cart sync across devices; Worker cron can send one abandoned-cart recovery email after one hour and applies a 24-hour cooldown. Browser-local recently viewed list and product comparison (up to four items).
- Category-based product recommendations based on the most recently viewed product.
- Flash-sale scheduling fields (start/end), product targeting and discount metadata in Admin configuration.
- Structured coupon definitions editor. Coupon eligibility, usage limits and discount application are not yet executed by a trusted quote/order endpoint.
- Weighted reward configuration editor and server-selected Spin & Win Worker route.
- Customer-owned wishlist, saved default address, order/payment/delivery history and rewards/referral display.
- Back-in-stock subscription capture, admin subscription list and Worker email dispatch endpoint.
- Product stock field, ordered 360-degree image frame URLs, size/color options and custom fit notes.
- Customer review submission and admin moderation.
- Order analytics summary and CSV order export.
- Cloudflare Worker source for authenticated spin claims, email/Telegram order notifications, paid-order loyalty/VIP progression, referral reward attribution and restock email alerts.
- Firebase RTDB rules for stock-alert subscriptions, customer profiles and referral-code registration.
- SEO title/description/Open Graph/Twitter metadata, Organization JSON-LD, sitemap, robots.txt and baseline Vercel security headers.
- Production readiness and Worker deployment documentation.

## Not yet production-complete

- Provider-specific payment create-session adapters and signed payment webhooks. Automatic online gateway checkout remains disabled until the selected provider and credentials are supplied.
- Full Firebase scheduled backup and tested restore. Browser JSON export only includes records already loaded in the admin session.
- Admin role management beyond the existing UID allowlist, conversion/session analytics, courier integration and delivery webhook synchronization.
- Real product photography for all 360-degree frames and verified size measurement data.
- Provider secrets, email sender verification, Telegram bot setup and Cloudflare deployment must be configured by the site owner.

## Validation performed

- TypeScript compiler JSX parse check completed for `src/App.jsx`.
- Cloudflare Worker JavaScript syntax check completed.
- Firebase rules and Vercel config JSON validation completed.
- CSS brace balance and ZIP integrity checks completed.
- `npm install` timed out in this environment; therefore `npm run build` and browser QA were not completed.


## v1.3 Admin controls
- Added a dedicated Features tab with grouped ON/OFF controls and plain-language usage/dependency instructions for 20 feature areas.
- Feature flags are stored with `settings/commerce` and merged with defaults for existing installations.
- Supported storefront areas now respect feature flags for wishlist, comparison, recent views, recommendations, reviews, back-in-stock UI, flash sale, exit popup, Spin & Win entry, size guide, custom-order notes, 360 viewer, rewards/referral display, and demo activity toast.
- Feature OFF does not delete data. Feature ON does not replace required Worker deployment, credentials, Firebase rules, payment webhooks, or other backend integrations.


## v1.4 secure checkout hardening
- Replaced browser-side authoritative order writes with authenticated `POST /aya/orders/create` Worker endpoint.
- Server recalculates prices from RTDB products, scheduled flash-sale discounts, coupon eligibility/discount, delivery fee and final total.
- Inventory is reserved with RTDB ETag conditional writes and compensating rollback on failed order persistence. Every product must have a valid integer `stock` value.
- Coupon usage is reserved with ETag conditional counter updates and rolled back if order persistence fails.
- Added per-user idempotency replay key for order submissions.
- Customer browser writes to `orders`, `userOrders`, `orderRequests` and `couponUsage` are denied by the included RTDB rules; Worker service-account access performs trusted writes.
- Worker now respects feature flags for Spin & Win, back-in-stock, email/Telegram notifications, loyalty, VIP and referral awards. Exit popup and demo activity toast also respect their feature toggles.
- Generic automatic gateway handoff is removed from the customer payment selector. COD and manual transfer remain available; manual transfers are never auto-marked paid.

## v1.4 remaining external release gates
- Set `VITE_COMMERCE_API_URL` to the deployed Worker URL in Vercel and local `.env`.
- Deploy Worker and configure Firebase service-account JSON, Firebase web API key/database URL, exact allowed origin, Resend and Telegram secrets as needed.
- Ensure each product has a correct stock count and verify all admin UIDs are present at `admins/{uid}: true`.
- Choose a real payment provider, supply merchant credentials, and implement its exact create-session + signature-verified webhook adapter before enabling automatic online payments.
- Run live browser checkout tests in COD and manual-payment modes, test simultaneous last-unit checkout, test payment reconciliation and restore-from-backup. These require the user's live Firebase/Cloudflare/Vercel configuration and cannot be certified from this source-only environment.


## Validation notes for v1.4 source archive
- JSX syntax parse passed with the TypeScript parser.
- Cloudflare Worker syntax check passed with `node --check`.
- Firebase and Vercel JSON files passed JSON parsing.
- CSS brace-balance check passed; mobile/tablet media queries exist in the stylesheet.
- `npm install` timed out in this execution environment, so a Vite production build could not be confirmed. Live browser interaction, Firebase rules publication and Worker deployment require the owner's connected accounts and were not performed.
