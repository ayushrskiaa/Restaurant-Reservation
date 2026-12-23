# HTTP API

All paths use /api/v1. JSON errors include message. Staff requests carry Authorization with the Bearer token from login. Amounts use INR except Razorpay checkout which uses paise.

| Method and path | Behavior |
| --- | --- |
| POST /staff/login | Send password to obtain a staff token |
| POST /staff/logout | Revoke the current token |
| GET /products | List available dishes |
| GET /products/manage | Staff list including unavailable dishes |
| POST /products, PUT /products/:id | Staff create or update title, price, category, image, description, featured, veg and available |
| DELETE /products/:id | Staff hide a dish |
| POST /products/upload | Staff multipart image, PNG/JPEG/WebP up to 5 MB |
| POST /orders | Send a UUID v4 requestId, customerName, phoneNumber, mode (Delivery or Pickup), address for delivery, items with id and quantity, totalPrice and paymentMethod (Cash on Delivery, UPI or Card). Retry unchanged payloads with the same key. |
| POST /orders/verify | Send requestId and Razorpay order, payment and signature fields |
| POST /orders/webhook | Signed Razorpay event with X-Razorpay-Signature |
| POST /orders/mine | Send requestIds array with up to 50 guest keys |
| GET /orders | Staff queue and history, excluding pending payments |
| PATCH /orders/:id/status | Staff submit next status in New → Preparing → Ready → Completed order. Completing cash orders records collection. |
| POST /reservations | Send firstName, lastName, email, phone, date (YYYY-MM-DD), time (HH:mm IST) and guests |
| GET /reservations | Staff recent and upcoming bookings |
| POST /chatbot/chat | Send message up to 500 characters when configured |

The login response contains token. Single order responses contain order and optionally payment. Lists contain products, orders or reservations. HTTP 409 indicates a conflict such as changed prices, invalid transitions or a full slot. See backend/test/integration.test.js for full request examples.
