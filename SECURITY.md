# Access and secrets

Staff share one configured operator password. Each login issues a random bearer token with an eight-hour lifetime. MongoDB stores token digests. Sign out to revoke the session. To revoke all sessions during a credential rotation, invalidate staff session records as well. There are no individual role assignments.

Guest request IDs authorize access to the associated order. Treat them as secrets. Keep them out of logs and URLs. The storefront remembers up to 20 keys in local browser storage. Clearing storage removes access. Avoid shared browsers for personal orders.

Keep database, staff, Gemini, Cloudinary and Razorpay secrets in the backend environment. Never place them in VITE variables. Report concerns privately to the maintainer and omit customer data and secrets.
