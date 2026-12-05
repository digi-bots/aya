# AYAᴎ Commerce Suite v1.5

## Admin experience
- Dedicated `/my-adminpanel` sign-in screen with no registration option.
- Admin authorization checks the authenticated Firebase UID at `admins/{uid}` rather than trusting a client-side email variable.
- Separate dark hybrid command-centre presentation with responsive navigation.
- Added customer directory derived from recorded orders and quick inventory controls.
- Added real-time latest-order pulse and verified-sales KPI. Verified sales include only orders whose payment status is `Verified` or `Paid`.

## Storefront experience
- Slim animated announcement ticker and configurable homepage noticeboard.
- Notification entry point, store sharing action, and floating offer tab.
- Configurable social profile links and expanded service/trust footer.
- Added installability manifest, service worker registration, and install prompt support where the browser supports it.

## Important limits
- Notification icon currently opens the store noticeboard and account entry point; browser push notifications are not configured.
- Public-facing order/payment activity feed is not fabricated. Admin live feed reads the protected orders data.
- Public satisfaction totals, partner badges, courier status feeds, and gateway settlement analytics require verified source data/integrations before being shown as live metrics.
- PWA install prompt availability depends on browser/platform install criteria.
