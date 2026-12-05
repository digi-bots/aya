# Production deployment checklist

## A. Cloudflare Worker
- [ ] Deploy `cloudflare-worker/worker.js` as the production Worker.
- [ ] Set `FIREBASE_WEB_API_KEY` and `FIREBASE_DATABASE_URL`.
- [ ] Set `ALLOWED_ORIGIN` to exactly `https://aya-green.vercel.app`.
- [ ] Set `STORE_URL` to `https://aya-green.vercel.app`.
- [ ] Add `FIREBASE_SERVICE_ACCOUNT_JSON` as a Worker Secret for the same Firebase project.
- [ ] Add Resend and Telegram secrets only if those features are enabled.
- [ ] Open `/health` and confirm `{ "ok": true }`.

## B. Firebase
- [ ] Confirm Authentication Email/Password is enabled.
- [ ] Confirm RTDB URL and project match the frontend environment variables.
- [ ] Publish `database.rules.json` in Realtime Database Rules.
- [ ] Add the administrator UID in RTDB at `admins/{firebase-auth-uid}: true` using Firebase Console/admin access.
- [ ] Add valid integer `stock` counts to every product.
- [ ] Verify the Worker service account can access RTDB.

## C. Vercel
- [ ] Preserve existing Firebase `VITE_*` environment variables.
- [ ] Add `VITE_COMMERCE_API_URL` with the production Worker base URL.
- [ ] Add the approved administrator UID as `admins/{uid}: true` in Realtime Database.
- [ ] Confirm the admin login route has no registration option and rejects non-allowlisted users.
- [ ] Redeploy Production after changing environment variables.
- [ ] Do not upload `.env` to GitHub. Keep it local and protected.

## D. Functional tests before public checkout
- [ ] Test new account registration and sign-in.
- [ ] Test a COD order with a product having stock.
- [ ] Confirm total is calculated by the Worker, not the browser.
- [ ] Confirm stock decreases by the ordered quantity exactly once.
- [ ] Retry the same checkout request and confirm the same order ID is returned.
- [ ] Test an invalid coupon and an exhausted coupon.
- [ ] Test two accounts ordering the last unit concurrently; only one should succeed.
- [ ] Test manual transfer order and confirm it remains `Under review` until admin verification.
- [ ] Test admin status update, customer order mirror and notification delivery.
- [ ] Test mobile widths (360, 390, 430 px), tablet (768 px), laptop (1366 px) and wide desktop.
- [ ] Test admin tabs, long forms, tables, modal scrolling, navigation and keyboard focus.
- [ ] Test cancellation/stock reconciliation and backup restore before scaling traffic.

## E. Payment provider release gate
Automatic online gateway payments must remain disabled until the exact provider's create-session API, webhook signature verification, replay protection, reconciliation and refund/cancel handling are implemented and tested. A transaction ID or return URL is not payment proof.
