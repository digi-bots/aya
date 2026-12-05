# AYAᴎ production readiness matrix

## Implemented in this source package · v1.4.0

- Exit-intent popup settings and cart/product targeting, session/cookie frequency and dimensions.
- Persistent browser cart and authenticated cloud cart sync; Cloudflare Worker cron can send abandoned-cart recovery emails when deployed with a verified email provider and Cron Trigger.
- Flash-sale schedule fields, product targeting and discount metadata in Admin configuration.
- Structured coupon definitions with server-side eligibility, discount calculation and atomic usage counter reservation during secure order creation.
- Server-selected Spin & Win endpoint contract and Cloudflare Worker implementation.
- Customer-owned wishlist, recently viewed history, product comparison (up to four products), category-based recommendations.
- Back-in-stock subscription capture and Admin subscription list; Worker email dispatch when stock is replenished.
- Product 360 frame URL editor and pointer rotation; actual multi-angle photography is required for true 360-degree viewing.
- Size guide, sizes/colours, fit notes and custom order notes.
- Customer dashboard with order/payment/delivery status, default address, rewards summary and referral link.
- Customer review submissions, admin moderation and public approved reviews.
- Admin order CSV export, product stock editor, sales/revenue overview and top-product summary.
- Authenticated Worker order creation with authoritative price calculation, scheduled campaign discount, coupon validation, delivery calculation, stock reservation using RTDB ETag compare-and-swap, compensating rollback and per-user idempotency replay.
- Customer client writes to authoritative order records are denied in the included RTDB rules. Generic unverified gateway handoff is disabled.
- Email/Telegram notification Worker starter; paid-order loyalty/VIP and referral award logic in Worker.
- Firebase rules for customer profiles, referral-code registration and stock-alert subscriptions.
- JSON export of currently loaded admin data, audit events, SEO metadata, sitemap, robots.txt, lazy-loaded collection images and baseline Vercel security headers.

## Still required before real production commerce

1. Replace legacy browser-side order creation with a trusted `/aya/orders/create` endpoint that recalculates all prices, campaign discounts, coupon usage, delivery fees and stock from RTDB. Then deny customer writes to `orders`, payment state, claims, rewards and VIP balances.
2. Implement `/aya/quote` and coupon usage reservation/commit. The admin coupon definitions are configuration, not proof of a live discount engine.
3. Implement provider-specific payment creation and signed webhooks for the chosen gateway. Never mark an order Paid from a client redirect.
4. Add transactional inventory reservation/decrement and order cancellation/restock logic.
5. Configure a proper email sender domain and Telegram bot/chat; test deliverability and notification retries.
6. Add Cloudflare WAF/rate limiting and abuse monitoring. Add a consent-aware analytics provider for actual sessions/conversion funnels.
7. Configure Firebase scheduled exports or Cloud Storage backups and test restoring into a separate database. The browser JSON export is not a full backup.
8. Implement admin roles beyond the current single UID allowlist; add MFA/strong account policy and auditable role changes.
9. Add courier API adapter/webhooks if automatic delivery tracking is required.
10. Add product photography (24–36 ordered frames per product), real size measurements, verified customer review workflow and final mobile/accessibility QA.

## Security note

The v1.4 storefront no longer writes authoritative orders directly from the browser. Secure checkout requires the deployed Worker and `VITE_COMMERCE_API_URL`. Manual wallet transfers remain unverified until admin review. Automatic online payments must remain disabled until a provider-specific signature-verified webhook is implemented. The source package alone does not deploy your Worker, update Firebase rules, or change Vercel environment variables.
