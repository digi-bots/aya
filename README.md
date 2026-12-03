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
8. In Authentication → Users, create the admin account using the email you will use for `VITE_ADMIN_EMAIL`.
9. Copy that user's **UID**. In Realtime Database → Data, add:
   ```json
   {
     "admins": {
       "PASTE_ADMIN_UID_HERE": true
     }
   }
   ```
   The `admins` path is intentionally write-locked in the rules. Only a project owner should assign admin UIDs from the Firebase console.
10. Add `VITE_ADMIN_EMAIL=your-admin-email@example.com` to `.env`. This only controls the admin UI visibility. **The database rules and UID allowlist are the actual authorization boundary.**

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
4. In Vercel → Project → Settings → Environment Variables, add every variable from `.env.example`, plus `VITE_ADMIN_EMAIL`.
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
- Admin section missing: set `VITE_ADMIN_EMAIL` to the exact admin login email and sign in with that account.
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
