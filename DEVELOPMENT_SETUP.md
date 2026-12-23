# Deployment and rollback

Use separate frontend and backend projects as before. Use Node 22 and install with npm ci in each root. Build frontend with npm run build and publish dist. For a standalone API run npm start with HOST=0.0.0.0 on managed hosting. The serverless entry is app.js.

1. Back up the target database. Rehearse on a copy. Set MONGO_URI and explicitly confirm MONGO_DB. The default remains Restaurant-Booking. Allow index creation. Check the products endpoint before routing traffic.
2. Check historical orders. The existing orderhistories collection is authoritative. The old orders collection is untouched. Reconcile any records missing from history before cutover. Older records have no guest access keys. Legacy Processing, Out for Delivery and Delivered map to New, Ready and Completed.
3. Confirm service slots and table capacity. The web form offers five IST slots with up to eight guests per table. TABLES_PER_SLOT defaults to ten. Check future reservations against capacity before cutover.
4. Set STAFF_PASSWORD and FRONTEND_URL_PROD (exact origin). Set TRUST_PROXY_HOPS only to the known proxy count behind a trusted ingress. Put shared rate limiting at the gateway for multi-instance deployments. Set VITE_API_URL to the API origin, or route /api on the same host. Use HTTPS.
5. For online payments configure Razorpay key ID, secret and a distinct webhook secret. Subscribe payment.captured to /api/v1/orders/webhook. Preserve original request bytes. Test capture, cancellation, repeated webhook delivery and recovery with sandbox keys before building with VITE_ENABLE_RAZORPAY=true. Cash works independently.
6. For image upload configure the three Cloudinary settings. Existing image URLs work without uploads. For optional chat set GEMINI_API_KEY, GEMINI_MODEL and VITE_ENABLE_CHAT=true.
7. Deploy API and web as a coordinated release. Old unauthenticated order history and payment routes have been removed. Invalidate obsolete cached clients. Set the mobile WebView URL to the new web origin if it changes.
8. Smoke test a booking, a pickup and staff acceptance. Monitor errors and reconcile pending payments against the provider. For rollback stop new orders, retain the current database and webhook events, revert both deployments together and reconcile post-cutover orders before accepting traffic. Keep legacy management routes behind an access gateway.
