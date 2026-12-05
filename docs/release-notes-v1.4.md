# AYAᴎ v1.4.0 release notes

## Security and checkout
- Browser no longer writes authoritative orders or customer order mirrors.
- `POST /aya/orders/create` requires a verified Firebase ID token and an idempotency key.
- Server reads authoritative product prices and validates active products, size/colour options, payment method, campaign schedule, coupon eligibility, coupon usage limit and delivery fee.
- Inventory reservation uses Firebase RTDB ETag compare-and-swap per product. Failed multi-item reservations are compensated by restoring earlier reservations.
- Order IDs are deterministic per customer and idempotency key, so retries replay the same order rather than create another order.
- Firebase rules deny customer writes to `orders`, `userOrders`, `orderRequests` and `couponUsage`.
- COD and manual transfer order creation are supported. Manual transfer orders remain `Under review`.
- Generic automatic gateway handoff is disabled. A real provider adapter and signature-verified webhook are still required.

## Feature control
- Worker now enforces admin feature flags for Spin & Win, back-in-stock dispatch, email and Telegram notifications, loyalty, VIP and referral awards.
- Exit popup and demo activity toast respect their feature flags in the storefront.
- Existing Admin → Features instructions remain available. Some features still depend on external services and provider setup.

## Important operational notes
- Every product must have an accurate non-negative integer `stock` field before secure checkout can accept it.
- If a Worker execution is interrupted between inventory reservation and order persistence, stock reconciliation may be required. Monitor Worker logs and compare product stock against open orders.
- Coupon usage is counted when a valid order is accepted, not when the order is paid. Define cancellation/refund policy operationally.
- This package does not automatically deploy Cloudflare, Firebase rules or Vercel environment variables.
