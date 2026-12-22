# API baseline

From backend/ on Node 22, run `npm ci` once and then `node --test baseline.test.mjs`. No .env or third-party keys are needed for this test.

The test starts Express on an ephemeral loopback port. It uses the existing routes, validators, controllers and Mongoose document validation with in-process fixtures for database reads and writes. The app's connection message refers to a mock. No MongoDB, file upload, AI or payment service is contacted.

## Before integrating the new UI

- Correct the checkout contract. The middleware expects phone and items[].productId while the controller and schema consume phoneNumber and items[].id. This baseline supplies both name pairs to exercise the accepted path.
- Verify the API on an isolated MongoDB server before trusting persistence or indexes. The existing connection code specifies Restaurant-Booking regardless of the URI database path and logs the URI. Remove that logging before configuring credentials.
- Test actual browser CORS, role boundaries, duplicate submissions, payment reconciliation and the failure case between order and history writes separately. The queue check simulates the current read endpoint without staff authentication.
