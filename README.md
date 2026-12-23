# Orderlytics

Restaurant ordering, reservations and a kitchen queue. The production site uses the Express API and MongoDB. The design preview under frontend/review is isolated and uses simulated orders. The App folder contains the existing WebView shell.

## Start locally

Use Node 22 and a local MongoDB server. Copy backend/.env.example to backend/.env and set STAFF_PASSWORD to a unique secret of at least 16 characters. In backend run `npm ci`, optionally `npm run seed` for an empty local orderlytics_dev database, then `npm start`. In frontend run `npm ci` and `npm run dev`. Vite forwards /api to localhost port 4000. Open / for the storefront or /#staff for operations.

## Structure

- frontend/src/features groups storefront, checkout and staff. src/lib/api.js centralizes API requests, deadlines and credentials.
- backend/app.js exposes Express for serverless deployments. server.js starts a long-running process. src contains session handling, connection management, catalog, reservations, orders, payments and chat.
- backend/models preserves the existing product, order history and reservation collections. New writes use one order record throughout the lifecycle.
- The staff queue refreshes every 15 seconds. The history page shows totals for completed orders matching the search. Customers can refresh recent orders on their original browser.

See [setup and rollout](DEVELOPMENT_SETUP.md), [API](API_DOCUMENTATION.md), [testing](TESTING_GUIDE.md) and [security](SECURITY.md).
