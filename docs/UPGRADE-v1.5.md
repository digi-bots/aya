# Upgrade to AYAᴎ v1.5.0

1. Back up the current GitHub repository and Firebase Realtime Database.
2. Extract this ZIP and replace the repository source with the contents of `aya-blazer-store/`.
3. Preserve your existing local `.env` file. This ZIP contains `.env.example`, not your private `.env`.
4. The `VITE_ADMIN_EMAIL` variable is no longer used. Admin access is checked using the authenticated Firebase UID at `admins/{uid}`. The old Vercel variable may be removed later; it is harmless if left temporarily.
5. Keep your existing Worker URL and Worker secrets. No Worker redeployment is required for these UI/admin updates.
6. Confirm the Firebase Data node `admins/{YOUR_ADMIN_UID}` is Boolean `true`. Do not create admin accounts from the website.
7. Commit and push the updated files to the connected GitHub branch, then wait for Vercel deployment to become Ready.
8. Test `/my-adminpanel` with the approved admin account, then sign out and confirm a normal customer account is denied.
9. In Admin → Settings, configure homepage content, noticeboard, support contacts, and social URLs. In Admin → Features, enable or disable the new storefront functions.

## Notes
- Do not replace `.env` with `.env.example`.
- This release does not add browser push delivery, automatic gateway settlement, courier API synchronization, or public live order tickers. Those require trusted integrations and verified data.
- A Vite production build could not be verified in the authoring environment because dependency installation timed out. Run `npm install` and `npm run build` in your development environment or confirm the Vercel build log before treating the deployment as validated.
