# Orderlytics design review

Use Node 22. From frontend, run `npm ci` on a clean install, then `npm run dev -- --host 127.0.0.1 --port 5183`. Open http://127.0.0.1:5183/review/ or http://127.0.0.1:5183/review/#staff . The original storefront still lives at the root. This review entry is deliberately excluded from the production build.

Choose the featured dish, add it to the cart, check out using the demo details, then follow the staff link and accept the ticket. Search, category filters, quantity changes and table booking are also available. All listings, service times and orders are illustrative. The cart uses local browser storage. Orders are scoped to the current page and staff changes reset on leaving that view. No live account, payment or database is used.

## Verification

- vite build on the original frontend passed with a large bundle warning.
- The demo checkout passed a bowl order to the kitchen queue and the accept action moved it into Preparing.
- No document-level horizontal overflow at storefront widths 320, 360, 390, 430, 740, 768, 820, 1024, 1280, 1440, 1920 and 2560. Staff widths checked at 320, 360, 390, 430, 768, 1024 and 1366. These are simulated viewport checks.
- See backend/BASELINE.md for the API harness. Before integration, align checkout fields, remove database URI logging, validate server pricing and staff permissions, and retest with isolated MongoDB and sandbox payments. The existing order dialog fetches a configured products endpoint without a timeout and conflates failure with an empty menu. The deployed delay remains unconfirmed.
