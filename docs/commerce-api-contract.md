# AYAᴎ trusted commerce API contract

The Vite client must never decide payment success, reward eligibility, coupon value, stock reservation or loyalty balances. Implement these routes in a trusted Cloudflare Worker/Cloud Run service and keep provider credentials in server secrets.

All authenticated routes require `Authorization: Bearer <Firebase ID token>`. The service must verify the token signature, issuer, audience, expiry and UID. Apply rate limits, request-size limits, idempotency and structured audit logs.

## POST /aya/spin

Request:
```json
{"action":"spin","idempotencyKey":"firebaseUid-uniqueValue"}
```

Response:
```json
{"reward":"Free delivery","couponCode":"AYA-UNIQUE"}
```

Server duties: enforce one-spin eligibility, determine the prize from server-side weighted rules, create a unique claim/coupon, persist the claim and reject duplicate idempotency keys. Never accept a reward or discount amount from the client.

## POST /aya/notify

Request:
```json
{"event":"order.created","orderId":"order-key","channels":{"email":true,"telegram":true},"telegramChatId":"configured-chat-id"}
```

Server duties: verify UID/order ownership or admin role, load the authoritative order from RTDB, select the customer/admin recipients from trusted records, send via configured email provider and Telegram Bot API, store delivery attempts/status, and prevent duplicate sends. Bot tokens and mail credentials are server secrets. Do not trust customer email, amount or message body supplied by the browser.

## POST /aya/rewards

Request:
```json
{"event":"order.created","orderId":"order-key","referralCode":"AYA-ABC123"}
```

Server duties: validate order ownership, payment state and fulfilment policy; award points only once; update a server-owned loyalty ledger and VIP tier; validate referral ownership and prevent self-referrals, repeated referrals and reward farming. Consider awarding referral credit only after the referred order is paid and delivered.

## Payment and coupon validation

The existing `/payments/create` UI handoff is not a complete gateway integration. A payment service must recalculate product prices, stock, shipping and coupon eligibility from RTDB/server records; create a provider session; persist provider references; verify signed webhooks; compare order ID, amount and currency; and process webhooks idempotently. A browser redirect must never set `paymentStatus` to `Paid`.

## Suggested RTDB records

- `spinClaims/{uid}/{claimId}`: server-written reward and idempotency data.
- `couponClaims/{uid}/{claimId}`: server-written coupon usage.
- `loyalty/{uid}`: server-written points balance and tier.
- `referrals/{uid}`: server-written referral attribution and reward state.
- `auditLogs/{logId}`: admin/server audit events.
- `notificationDeliveries/{eventId}`: server-written email/Telegram delivery status.

The included RTDB rules deliberately prevent customers from writing their own reward balances or claims. Admin SDK writes from a trusted backend bypass RTDB client rules; protect the backend itself.
