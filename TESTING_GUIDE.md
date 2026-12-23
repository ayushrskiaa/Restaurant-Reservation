# Checks

Run npm ci in each app. In frontend run npm run lint and npm run build. In backend run npm test. Tests launch a loopback MongoDB process with temporary storage. The first run downloads MongoDB unless MONGOMS_SYSTEM_BINARY points to an installed binary. Payment tests use provider fixtures and signed test events.

On staging verify cart persistence after reload, unavailable items, updated prices, checkout retry, order history and the staff queue. Confirm two browsers cannot book the final table concurrently. Check search, editing dishes and uploading images. Test customer and staff layouts at 320, 390, 768, 1024 and 1440 CSS pixels. Exercise the mobile wrapper, iOS Safari, Android Chrome and keyboard navigation before release. See DEVELOPMENT_SETUP.md for provider tests.
