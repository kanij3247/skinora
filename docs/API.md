# Skinora — Backend API Reference

This reference was written from the route files in `server/src/routes/` and `server/src/index.js`, and the examples were checked against the running server.

- **Base URL (development):** `http://localhost:5000/api`
  (the React dev server on port 5173 forwards `/api` to port 5000, so the website calls `/api/...`)
- **Format:** all request and response bodies are JSON (`Content-Type: application/json`), except the image upload, which is `multipart/form-data`.
- **Errors:** every error response has the shape `{ "message": "Human-readable explanation" }`.
- **Rate limit:** 600 requests per 15 minutes per IP address on all `/api` routes. Responses include `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset` headers; going over the limit returns **429**.
- **Admin authentication:** endpoints marked 🔒 need the header
  `Authorization: Bearer <token>` where `<token>` comes from `POST /api/auth/login`. Tokens are valid for 7 days.
- **Customer authentication:** endpoints marked 👤 need a **customer** token from `POST /api/customer/login` or `/register` (see section 5b). Admin and customer tokens are not interchangeable.

## Endpoint summary

| # | Method | Path | Auth | Purpose |
|---|---|---|---|---|
| 1 | GET | `/api/health` | — | Server health check |
| 2 | GET | `/api/products` | — | List / filter / search / sort products |
| 3 | GET | `/api/products/:slug` | — | One product + related products |
| 4 | POST | `/api/orders` | 👤 | Place an order — Cash on Delivery or online payment (customer login required) |
| 5 | GET | `/api/orders/track` | — | Track an order (order number + phone) |
| 6 | ~~POST~~ | ~~`/api/public/subscribers`~~ | — | Newsletter sign-up — removed on 18 Dec 2026 (all subscriber features were removed) |
| 7 | POST | `/api/public/contact` | — | Send a contact message |
| 7a | GET | `/api/ai/config` | — | Is the AI chat box switched on? |
| 7b | POST | `/api/ai/chat` | — | Ask the AI assistant (Google Gemini) |
| 8 | POST | `/api/auth/login` | — | Admin login, returns a token |
| 9 | GET | `/api/auth/me` | 🔒 | Current admin user |
| 10 | GET | `/api/admin/stats` | 🔒 | Dashboard figures |
| 10a | POST | `/api/admin/ai-report` | 🔒 | Weekly or monthly sales report with AI analysis |
| 11 | POST | `/api/admin/upload?folder=products\|banners` | 🔒 | Upload one product or banner image |
| 12 | GET | `/api/admin/products` | 🔒 | All products (including hidden) |
| 13 | POST | `/api/admin/products` | 🔒 | Create a product |
| 14 | PUT | `/api/admin/products/:id` | 🔒 | Update a product |
| 15 | DELETE | `/api/admin/products/:id` | 🔒 | Delete a product |
| 16 | GET | `/api/admin/orders` | 🔒 | All orders, optional status filter |
| 17 | PATCH | `/api/admin/orders/:id/status` | 🔒 | Change order status (adjusts stock on cancel / reopen) |
| 18 | DELETE | `/api/admin/orders/:id` | 🔒 | Delete an order |
| 20 | GET | `/api/admin/messages` | 🔒 | Contact messages |
| 21 | PATCH | `/api/admin/messages/:id` | 🔒 | Mark a message New / Resolved |
| 22 | DELETE | `/api/admin/messages/:id` | 🔒 | Delete one contact message |
| 23 | DELETE | `/api/admin/messages?confirm=DELETE_ALL_MESSAGES` | 🔒 | Delete all contact messages |
| 26 | GET | `/api/banners` | — | Enabled homepage banners |
| 27 | GET | `/api/admin/banners` | 🔒 | All homepage banners + original defaults |
| 28 | PUT | `/api/admin/banners/:key` | 🔒 | Save one homepage banner |
| 35 | POST | `/api/customer/register` | — | Create a customer account (returns a customer token) |
| 36 | POST | `/api/customer/login` | — | Customer login with email or mobile |
| 37 | GET | `/api/customer/me` | 👤 | Own profile |
| 38 | PUT | `/api/customer/me` | 👤 | Update own name / mobile |
| 39 | PUT | `/api/customer/me/password` | 👤 | Change own password |
| 40 | GET | `/api/customer/cart` | 👤 | Saved bag |
| 41 | PUT | `/api/customer/cart` | 👤 | Save the bag |
| 42 | POST | `/api/customer/cart/merge` | 👤 | Merge the guest bag into the saved bag |
| 43 | GET | `/api/customer/orders` | 👤 | Own orders |
| 44 | GET | `/api/customer/orders/:orderNumber` | 👤 | One own order |
| 44a | POST | `/api/customer/orders/:orderNumber/cancel` | 👤 | Cancel an own order (until it is packed) |
| 45 | GET | `/api/hero-banner` | — | The homepage hero banner (`null` when hidden) |
| 46 | GET | `/api/admin/hero-banner` | 🔒 | Homepage hero banner settings + original defaults |
| 47 | PUT | `/api/admin/hero-banner` | 🔒 | Save (publish) the homepage hero banner |
| 48 | GET | `/api/payments/config` | — | Is online payment (SSLCOMMERZ) switched on? sandbox / live |
| 49 | POST | `/api/payments/sslcommerz/success` | — | SSLCOMMERZ return link after a payment (checked with SSLCOMMERZ) |
| 50 | POST | `/api/payments/sslcommerz/fail` | — | SSLCOMMERZ return link after a failed payment |
| 51 | POST | `/api/payments/sslcommerz/cancel` | — | SSLCOMMERZ return link after a cancelled payment |
| 52 | POST | `/api/admin/payments/:orderId/check` | 🔒 | Ask SSLCOMMERZ again whether an online order was paid |

Static files (not under `/api`): `GET /uploads/products/<file>`, `/uploads/banners/<file>` (and older `/uploads/<file>`) serve admin-uploaded images. In production, any other non-API path serves the React app from `client/dist/`.

## Common status codes

| Code | Meaning in this API |
|---|---|
| 200 | Success |
| 201 | Created (order, message, product, upload) |
| 400 | Invalid input — missing/invalid fields, unknown size, not enough stock, invalid ID, failed database validation |
| 401 | Customer routes: `Please log in to continue.` with `code: "LOGIN_REQUIRED"`. Admin routes: `Authentication required` (no token) or `Invalid or expired session` (bad/expired token); `Invalid email or password` on login |
| 403 | `Admin access required` (valid token but user is not an admin — e.g. a customer token) |
| 409 | Email or mobile number already used by another customer account |
| 404 | Item not found |
| 429 | Too many requests (rate limit) |
| 500 | Unexpected server error |

---

## 1. Health

### `GET /api/health`
Checks that the API is running.

**Response 200**
```json
{ "status": "ok", "brand": "Skinora", "tagline": "Because Real Matters" }
```

---

## 2. Products (public)

Only products with `isActive: true` are returned by these endpoints.

### `GET /api/products`
List products with optional filters, search and sorting.

**Query parameters** (all optional; list parameters accept comma-separated values, e.g. `category=Serum,Toner`)

| Parameter | Type | Description |
|---|---|---|
| `category` | list | `Cleanser`, `Toner`, `Serum`, `Moisturizer`, `Sunscreen`, `Eye Care`, `Exfoliant & Mask` |
| `routineStep` | list | `Cleanse`, `Treat`, `Moisturize`, `Protect` |
| `brand` | list | Brand names, e.g. `COSRX` |
| `skinType` | list | Matches if the product has **any** of the given skin types, e.g. `Oily,Sensitive` |
| `concern` | list | Matches if the product has **any** of the given concerns, e.g. `Hydration` |
| `priceBucket` | list | `under_1000`, `1000_1499`, `1500_1999`, `2000_plus` (based on the cheapest size) |
| `minPrice`, `maxPrice` | number | Range on the cheapest size price (৳) |
| `bestSeller`, `newArrival`, `featured` | `true` | Only products with that badge |
| `featuredGroup` | string | `essentials` or `treatments` |
| `q` | string | Case-insensitive text search in name, brand, category, routine step, summary, description, key actives, concerns and skin types |
| `sort` | string | `featured` (default), `best_selling`, `newest`, `price_asc`, `price_desc`, `name_asc` |

**Example:** `GET /api/products?category=Toner&sort=price_asc`

**Response 200**
```json
{
  "products": [
    {
      "_id": "6b0f36898c98e279024ba6be",
      "name": "Anua Heartleaf 77% Soothing Toner",
      "slug": "anua-heartleaf-77-soothing-toner",
      "brand": "Anua",
      "category": "Toner",
      "routineStep": "Cleanse",
      "featuredGroup": "essentials",
      "shortSummary": "Cult-favorite calming essence toner with 77% heartleaf.",
      "description": "A featherlight, alcohol-free soothing toner…",
      "images": ["/images/prod-cleanser-gel.jpg", "/images/story-textures.jpg"],
      "variants": [
        { "_id": "…", "label": "150ml", "price": 1290, "stock": 26, "sku": "SKN-ANU-T150" },
        { "_id": "…", "label": "250ml", "price": 1790, "stock": 18, "sku": "SKN-ANU-T250" }
      ],
      "skinTypes": ["Sensitive", "Oily", "Combination", "Acne-Prone"],
      "concerns": ["Soothing", "Acne & Blemishes", "Hydration"],
      "keyActives": "77% Houttuynia Cordata Extract, Panthenol, Centella Asiatica",
      "benefits": "…",
      "howToUse": "…",
      "isBestSeller": true,
      "isNewArrival": false,
      "isFeatured": true,
      "isActive": true,
      "sortOrder": 5,
      "createdAt": "2026-12-01T21:05:13.878Z",
      "updatedAt": "2026-12-01T21:05:13.878Z",
      "minPrice": 1290,
      "totalStock": 44
    }
  ],
  "total": 2,
  "facets": {
    "totalActive": 20,
    "categories": { "Cleanser": 4, "Toner": 2, "Serum": 7, "…": 0 },
    "brands": { "COSRX": 2, "Anua": 3, "…": 0 },
    "skinTypes": { "Oily": 11, "…": 0 },
    "concerns": { "Hydration": 10, "…": 0 },
    "routineSteps": { "Cleanse": 7, "Treat": 8, "Moisturize": 3, "Protect": 2 },
    "priceBuckets": { "under_1000": 3, "1000_1499": 11, "1500_1999": 6, "2000_plus": 0 }
  }
}
```
`facets` always counts **all** active products (not just the filtered ones) and is used to show the numbers next to each filter. `minPrice` = cheapest size price; `totalStock` = sum of all sizes' stock.

**Discounts.** Each product also has `discountPercent` (0–90, 0 = no discount; set in Admin → Products). In the public product answers (`GET /api/products`, `GET /api/products/:slug` and its `related`), each size's `price` is the price **to pay** (after the discount, rounded to whole taka) and `regularPrice` the price before it; `minPrice` / `regularMinPrice` are the cheapest of each. Without a discount both are the same. Price filters and price sorting use the price to pay. Orders, the saved bag and routine sets are always charged at this price on the server (`server/src/services/productPricing.js`).

### `GET /api/products/:slug`
One product by its URL slug, plus up to 4 related active products (same category or a shared concern, best sellers first).

**Example:** `GET /api/products/anua-heartleaf-77-soothing-toner`

**Response 200**
```json
{ "product": { "…same fields as above…" }, "related": [ { "…" }, { "…" }, { "…" }, { "…" } ] }
```

**Errors:** `404 { "message": "Product not found" }`

---

## 3. Orders

### `POST /api/orders` 👤
**Requires a customer login** (`Authorization: Bearer <customer token>`); without one the answer is **401** `LOGIN_REQUIRED`. The new order is linked to the customer (`customer` field = the customer's id) and the customer's saved bag is emptied.

Places an order paid by **Cash on Delivery** (default) or **online** (SSLCOMMERZ, see [3b](#3b-online-payment-sslcommerz)). The server ignores any prices sent by the browser: it looks up each product and size, uses the real price, checks stock, reduces stock, and calculates the delivery fee and total.

**Request body**
```json
{
  "customerName": "Rahim Uddin",
  "phone": "01712345678",
  "area": "inside_dhaka",
  "address": "House 12, Road 5, Dhanmondi, Dhaka",
  "note": "Please call before delivery",
  "items": [
    { "productId": "6b0f36898c98e279024ba6be", "variantLabel": "150ml", "quantity": 2 }
  ]
}
```

| Field | Required | Rules |
|---|---|---|
| `customerName` | yes | Not empty |
| `phone` | yes | At least 10 digits |
| `area` | yes | `inside_dhaka` (৳70 delivery) or `outside_dhaka` (৳120 delivery) |
| `address` | yes | Not empty |
| `note` | no | Free text |
| `paymentMethod` | no | `"cod"` (default) or `"online"`. `"online"` only works when online payment is switched on (otherwise **400**). |
| `items` | yes | At least one item. Each item: `productId`, `variantLabel` (size, e.g. `"150ml"`), `quantity` (≥ 1). Optional `name` is only used in error messages. |

Stock is checked for the whole order together (the same product and size on two lines is added up) and is
reduced only if still available; if anything fails, no stock is taken.

**Response 201**
```json
{
  "order": {
    "_id": "…",
    "orderNumber": "SKN-1000657",
    "customerName": "Rahim Uddin",
    "phone": "01712345678",
    "area": "inside_dhaka",
    "address": "House 12, Road 5, Dhanmondi, Dhaka",
    "note": "Please call before delivery",
    "items": [
      {
        "product": "6b0f36898c98e279024ba6be",
        "name": "Anua Heartleaf 77% Soothing Toner",
        "slug": "anua-heartleaf-77-soothing-toner",
        "image": "/images/prod-cleanser-gel.jpg",
        "variantLabel": "150ml",
        "price": 1290,
        "quantity": 2
      }
    ],
    "subtotal": 2580,
    "deliveryFee": 70,
    "total": 2650,
    "paymentMethod": "Cash on Delivery",
    "status": "Pending",
    "createdAt": "…",
    "updatedAt": "…"
  }
}
```
Order numbers have the form `SKN-` + (10001 + number of existing orders) + 2 random digits.

**Errors (400)**
| Message | Cause |
|---|---|
| `Full name is required` | Missing name |
| `Valid mobile number is required` | Fewer than 10 digits |
| `Please choose a valid delivery area` | `area` not one of the two values |
| `Delivery address is required` | Missing address |
| `Your bag is empty` | No items |
| `Sorry, <product> (<size>) just sold out. Please update your bag.` | Stock changed while the order was being placed |
| `Product unavailable: <name>` | Unknown, inactive or invalid product ID |
| `Selected size unavailable for <product>` | `variantLabel` does not exist |
| `Only <n> left in stock for <product> (<size>)` | Quantity exceeds stock |

### `GET /api/orders/track`
Look up an order with its order number and the phone number used at checkout. The order number is case-insensitive; phones are compared on their last 8 digits (so `01712345678` and `+8801712345678` both match).

**Example:** `GET /api/orders/track?orderNumber=SKN-1000657&phone=01712345678`

**Response 200** — `{ "order": { …same fields as above… } }`

**Errors**
| Code | Message |
|---|---|
| 400 | `Order number and phone number are required` |
| 404 | `No order found matching that order number` |
| 404 | `Phone number does not match this order` |

---

## 3b. Online payment (SSLCOMMERZ)

Guide for shop owners: [ONLINE_PAYMENT_GUIDE.md](ONLINE_PAYMENT_GUIDE.md). Settings in `server/.env`: `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE` (default `false` = sandbox, no real money), `SERVER_PUBLIC_URL`.

**Order fields** (every order): `paymentMethod` (`"Cash on Delivery"` or `"Online Payment"`), `paymentStatus` — `Unpaid` (COD; older orders without the field count as this), `Pending`, `Paid`, `Failed`, `Cancelled`. Online orders also have `payment`: `{ provider, mode: simulation|sandbox|live, tranId, valId, bankTranId, cardType, amount, currency, paidAt, failedReason, note }`. The delivery `status` is separate. Customers' order endpoints (43, 44) return `paymentStatus` and only `payment.mode`, `cardType`, `paidAt`, `amount` (no gateway IDs).

### `POST /api/orders` with `"paymentMethod": "online"` 👤
Same checks as a COD order; the stock is reserved and the order is saved with `paymentStatus: "Pending"`. The customer's saved bag is **not** emptied yet. The server asks SSLCOMMERZ for a payment page.

| Status | Body |
|---|---|
| 201 | `{ order, payment: { redirectUrl } }` — send the browser to `redirectUrl` (the SSLCOMMERZ page) |
| 400 | Online payment is switched off |
| 502 | SSLCOMMERZ could not start the payment. The order is saved as Cancelled / Failed and the stock is returned. |

### `GET /api/payments/config`
`{ "enabled": true, "mode": "sandbox", "provider": "SSLCOMMERZ" }` — never contains the Store ID or password.

### `POST /api/payments/sslcommerz/success | fail | cancel`
Called by the **customer's browser** when SSLCOMMERZ sends it back (HTML form fields, e.g. `tran_id`, `val_id`). Nothing in it is trusted:
- **success**: the backend calls SSLCOMMERZ's *Validation API* with `val_id` and checks status `VALID`/`VALIDATED`, the same `tran_id`, the same amount and currency `BDT` → `paymentStatus: Paid`, the saved bag is emptied. Anything else leaves the order `Pending` (reason in `payment.failedReason`).
- **fail / cancel**: only for `Pending` payments. The backend first asks SSLCOMMERZ (*Transaction Query API* by `tran_id`); if a valid payment exists the order becomes Paid, otherwise it becomes `status: Cancelled` with `paymentStatus: Failed / Cancelled` and the stock is returned.
- Repeated calls are safe (a payment is never counted twice, stock never returned twice).
- Answer: **303** redirect to `<CLIENT_ORIGIN>/payment/result?order=<orderNumber>&result=paid|failed|cancelled|pending|unknown`. The result page reads the real status from `GET /api/customer/orders/:orderNumber`.
- No IPN is used: SSLCOMMERZ's server cannot reach `localhost`.
- **Local simulation** (`SSLCOMMERZ_SIMULATOR=true`, `mode: "simulation"`): the same steps run against `/sslcommerz-simulator` on this backend instead of SSLCOMMERZ. Otherwise that address answers 404. An order is only ever checked by the gateway it was started with.

### `POST /api/admin/payments/:orderId/check` 🔒
Asks SSLCOMMERZ about an online order. Marks it **Paid** only if SSLCOMMERZ has a valid payment with the right amount.

| Status | Body |
|---|---|
| 200 | `{ order, message }` — e.g. "SSLCOMMERZ confirmed the payment…", "…no successful payment… Nothing was changed." or "already paid" |
| 400 | Not an online order, or online payment is not set up |
| 404 | Order not found |
| 502 | SSLCOMMERZ could not be reached, or refused the check (e.g. wrong store password). Nothing was changed. |

**Other effects:** `PATCH /api/admin/orders/:id/status` to `Cancelled` on an order whose payment is `Pending` also sets `paymentStatus: Cancelled`. `GET /api/admin/stats` → `totalRevenue` counts non-cancelled COD orders and online orders only when `Paid`.

## 4. Contact (public)

The newsletter sign-up `POST /api/public/subscribers` and the admin subscriber endpoints (`GET`/`DELETE /api/admin/subscribers`) were removed on 18 Dec 2026. They now answer 404.

### `POST /api/public/contact`
**Request**
```json
{
  "name": "Ayesha",
  "phone": "01812345678",
  "email": "ayesha@example.com",
  "subject": "Routine for oily skin",
  "message": "Which cleanser suits oily, acne-prone skin?"
}
```
`name` and `message` are required; `phone`, `email` and `subject` are optional (`subject` defaults to `Skincare Guidance`).

| Code | Response |
|---|---|
| 201 | `{ "message": "Your message has been received. Our skincare team will reply shortly.", "contactMessage": { "_id", "name", "phone", "email", "subject", "message", "status": "New", "createdAt", "updatedAt" } }` |
| 400 | `{ "message": "Name and message are required" }` |

---

## 4b. AI chat "Ask Skinora" (public)

Guide: [AI_CHAT_GUIDE.md](AI_CHAT_GUIDE.md). Setting in `server/.env`: `GEMINI_API_KEY` (empty = switched off). Nothing of the conversation is saved.

### `GET /api/ai/config`
`{ "enabled": true, "maxLength": 500 }` — the key itself is never sent.

### `POST /api/ai/chat`
**Request** — the conversation, the new question last (only the last 9 messages are used)
```json
{ "messages": [{ "role": "user", "text": "Which moisturizer is good for dry skin?" }] }
```
`role` is `user` or `assistant`. A question may have at most 500 characters. Own limit: 20 questions per 5 minutes per IP address.

| Code | Response |
|---|---|
| 200 | `{ "reply": "…", "products": [{ "slug", "name", "brand", "image", "price", "manySizes", "discountPercent" }] }` — at most 3 products, all active and in stock, with today's prices from MongoDB |
| 400 | Empty, too long or malformed question |
| 429 | Too many questions from this visitor |
| 503 | Switched off, Google's free limit reached, or Gemini did not answer |

---

## 5. Authentication

### `POST /api/auth/login`
**Request:** `{ "email": "<admin email>", "password": "<admin password>" }`

**Response 200**
```json
{
  "token": "<JWT — send as: Authorization: Bearer <token>>",
  "user": { "id": "…", "name": "Skinora Admin", "email": "<admin email>", "role": "admin" }
}
```

**Errors:** `400 Email and password are required` · `401 Invalid email or password`

### `GET /api/auth/me` 🔒
Returns the logged-in admin (the password hash is never included).

**Response 200**
```json
{ "user": { "_id": "…", "name": "Skinora Admin", "email": "<admin email>", "role": "admin", "createdAt": "…", "updatedAt": "…" } }
```

---

## 5b. Customer accounts 👤

Customers have their own accounts, completely separate from admin login.

- Customer tokens come from `POST /api/customer/register` or `POST /api/customer/login`, last **7 days**, and are sent as `Authorization: Bearer <customer token>`.
- A customer token **cannot** be used on `/api/admin/*` or `/api/auth/me` (→ 403), and an admin token **cannot** be used on `/api/customer/*` or to place an order (→ 401).
- When a customer token is missing, invalid or expired the answer is **401** `{ "message": "Please log in to continue.", "code": "LOGIN_REQUIRED" }`.
- Password hashes are never sent back. Passwords are stored with bcrypt (10 rounds).
- Rate limits (per IP): login — 10 **failed** attempts per 15 minutes; register — 10 per hour; password change — 10 failed attempts per 15 minutes. Over the limit → **429**.

**Customer object returned by the API:** `{ "id", "name", "email", "phone", "createdAt" }`

### `POST /api/customer/register`
```json
{ "name": "Rahim Uddin", "email": "rahim@example.com", "phone": "01712345678",
  "password": "Skin1234", "confirmPassword": "Skin1234" }
```
- **Email:** must look like an email; stored in lower case.
- **Mobile:** Bangladesh mobile. `01712345678`, `+8801712345678`, `8801712345678` and `017-1234 5678` are all accepted and stored as `01712345678`.
- **Password:** 8–72 characters with at least one letter and one number; `confirmPassword` must match.
- **Name:** 2–60 characters.

**201** → `{ "token": "...", "customer": { ... } }` (the customer is logged in straight away)
**400** → `{ "message": "Please correct the highlighted fields.", "errors": { "email": "...", "phone": "...", "password": "...", "confirmPassword": "...", "name": "..." } }`
**409** → email or mobile already registered (`errors.email` or `errors.phone` says which).

### `POST /api/customer/login`
```json
{ "identifier": "rahim@example.com or 01712345678", "password": "Skin1234" }
```
**200** → `{ "token": "...", "customer": { ... } }`
**401** → `Incorrect email/mobile number or password.` (the same message whether the account exists or not). Admin accounts cannot log in here.

### `GET /api/customer/me` 👤
**200** → `{ "customer": { ... } }`

### `PUT /api/customer/me` 👤
Update name and mobile: `{ "name": "...", "phone": "..." }`. Email cannot be changed. **409** if the mobile belongs to another account.

### `PUT /api/customer/me/password` 👤
`{ "currentPassword": "...", "newPassword": "...", "confirmPassword": "..." }` → **200** on success, **400** if the current password is wrong or the new one is too weak / does not match.

### Saved bag
The bag of a logged-in customer is saved in their account (`users.cart`). The browser sends only *what* is in the bag; names, pictures, prices and stock limits always come from the database.

Bag line sent by the browser: `{ "productId": "...", "variantLabel": "50ml", "quantity": 2 }`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/customer/cart` 👤 | Read the saved bag |
| PUT | `/api/customer/cart` 👤 | Replace the saved bag with `{ "items": [...] }` (the website does this automatically, ½ second after each change) |
| POST | `/api/customer/cart/merge` 👤 | Add the guest bag `{ "items": [...] }` to the saved bag — used right after login / register |

All three return `{ "items": [ { key, productId, name, slug, image, variantLabel, price, maxStock, quantity, ... } ], "removed": 0, "reduced": 0 }`.
Rules: the same product + size is combined into one line with the quantities added; quantities are cut to the stock available now (`reduced` counts these); hidden, deleted, out-of-stock or invalid items are dropped (`removed` counts these); at most 50 lines.

### `GET /api/customer/orders` 👤
The logged-in customer's own orders, newest first → `{ "orders": [ ... ] }`. Orders placed before customer accounts existed are not linked to anyone and do not appear here.

### `POST /api/customer/orders/:orderNumber/cancel` 👤
No body. Works while the status is `Pending` or `Confirmed` and the order is not paid online. The status becomes `Cancelled`, `cancelledBy` becomes `"customer"`, the stock is returned once, and an unfinished online payment is closed. Answer `200 { order, message }`, `404` (not this customer's order) or `409 { message }` (already packed, paid or cancelled).

### `GET /api/customer/orders/:orderNumber` 👤
The order also has `canCancel` (true / false): the website shows the **Cancel order** button when it is true.
One of the customer's own orders → `{ "order": { ... } }`. Someone else's order number gives **404**.

---

## 6. Admin endpoints 🔒

All `/api/admin/*` routes require `Authorization: Bearer <token>`.
Without it → `401 Authentication required`; with an invalid/expired token → `401 Invalid or expired session`; non-admin user → `403 Admin access required`.

### `POST /api/admin/ai-report`
**Request:** `{ "period": "weekly" | "monthly", "language": "en" | "bn" }` — the last 7 or 30 days (Bangladesh time), compared with the same number of days before. Own limit: 10 reports per 5 minutes.

**Response 200:** `totals`, `previous`, `change` (percent, `null` = nothing to compare with), `daily`, `topProducts`, `byStatus`, `byPayment`, `byArea`, `toPrepare`, `waiting`, `lowStock`, and `ai`: `{ headline, summary, goingWell, needsAttention, suggestions }`. If the AI cannot answer, `ai` is `null` and `aiMessage` says why; the numbers are always complete. No customer details are sent to the AI and nothing is saved.
`400` = unknown period or language.

### `GET /api/admin/stats`
Figures for the dashboard Overview tab.

**Response 200**
```json
{
  "totalRevenue": 11510,
  "totalOrders": 7,
  "pendingOrders": 3,
  "deliveredOrders": 1,
  "totalProducts": 20,
  "activeProducts": 20,
  "lowStock": [ { "productId": "…", "name": "COSRX Low pH Good Morning Gel Cleanser", "variantLabel": "50ml", "stock": 2 } ],
  "unreadMessages": 2,
  "statusCounts": { "Pending": 3, "Confirmed": 1, "Delivered": 1, "Cancelled": 2 },
  "recentOrders": [ { "…6 most recent orders…" } ]
}
```
- `totalRevenue` = sum of `total` for all orders that are **not** Cancelled.
- `lowStock` = every size of a visible product with 2 or fewer in stock (`LOW_STOCK_AT` in `adminDashboardRoutes.js`), emptiest first. The dashboard shows it as the yellow "Low stock" message.
- `unreadMessages` = contact messages with status `New`.

### `POST /api/admin/upload?folder=products|banners`
Upload **one** image. **Body:** `multipart/form-data` with a single file field named `image`.

- `folder` = `products` (default) → `server/uploads/products/`; `banners` → `server/uploads/banners/`.
- Allowed: JPG/JPEG, PNG, WebP, GIF — both the file name extension and type must match, **and** the file's content
  must really be an image (checked from its first bytes). Maximum **5 MB**.
- Saved with a unique name: `<timestamp>-<random>-<cleaned original name>.<ext>`.
- Only the returned path is stored in MongoDB (product `images` or banner `images[].url`), never the file itself.
- Upload is separate from saving: an uploaded file is only used once a product or banner is saved with its path.

| Code | Response |
|---|---|
| 201 | `{ "url": "/uploads/products/1796286598562-6bc463-gold.png", "size": 40211, "folder": "products" }` |
| 400 | `Only JPG, PNG, WebP and GIF images are allowed.` · `This file is not a valid image.` · `This image is too large. The maximum size is 5 MB.` · `Please upload one image at a time (form field "image").` · `Invalid upload folder. Use one of: products, banners.` · `No image file provided` |

### Homepage banners — overview

The three promotional banners of the homepage carousel (slides 2–4): keys `brighten` (Cleanse & Brighten),
`spf` (Barrier & Sun Protection) and `calm` (Soothe & Restore). Until a banner is saved for the first time,
its original content from `server/src/config/homepageBannerDefaults.js` is used.

**Banner object**
```json
{
  "key": "brighten",
  "position": 1,
  "eyebrow": "Morning & Evening Ritual",
  "heading": "Cleanse & Brighten",
  "headingHighlight": "Brighten",
  "description": "Gentle low-pH cleansing paired with niacinamide…",
  "primaryButton": { "label": "Shop brightening", "link": "/shop?concern=Brightening" },
  "secondaryButton": { "label": "View cleansers", "link": "/shop?category=Cleanser" },
  "images": [
    { "url": "/uploads/banners/1796286545435-c74462-spring.png", "caption": "Step 1 · Low pH Gel Cleanser" },
    { "url": "/images/prod-serum-vitc.jpg", "caption": "Step 2 · Brightening Serum" }
  ],
  "specs": ["Dermatologist-loved actives", "Inside Dhaka ৳70 · Outside ৳120"],
  "isActive": true
}
```

### `GET /api/banners`
Public. The **enabled** banners in display order (disabled banners are left out).
**Response 200** — `{ "banners": [ { …banner object… } ] }`

### `GET /api/admin/banners` 🔒
All three banners (including disabled ones), each with `name`, `isCustomized` (saved at least once) and
`updatedAt`, plus the original content for "Restore original".
**Response 200** — `{ "banners": [ … ], "defaults": { "brighten": { … }, "spf": { … }, "calm": { … } } }`

### `PUT /api/admin/banners/:key` 🔒
Save (create or replace) one banner. Send the banner fields (`key`/`position` are fixed by the server).

Validation rules:
- `heading` required, ≤ 80 characters; `headingHighlight` ≤ 40 and must appear exactly in `heading` (or be empty)
- `eyebrow` ≤ 60, `description` ≤ 300, `specs` at most 2 lines of ≤ 60 characters
- `primaryButton` label (≤ 40) and link required; `secondaryButton` optional but needs both label and link
- links must start with `/` (a page of this site, not `//`) or `http://` / `https://`
- exactly 2 `images`; each `url` must be a site path `/images/…` or `/uploads/…` ending in .jpg/.jpeg/.png/.webp/.gif; captions ≤ 80

| Code | Response |
|---|---|
| 200 | `{ "banner": { …saved banner, isCustomized: true… } }` |
| 400 | `{ "message": "…all problems…", "errors": ["Heading is required.", …] }` |
| 404 | `{ "message": "Banner not found" }` (unknown key) |

### Homepage hero banner

The **one** banner at the top of the homepage. It is a single record in the MongoDB collection `herobanners` with
key `main` (unique), so a second banner cannot exist. Until it is first saved, the original banner from
`server/src/config/heroBannerDefaults.js` is used. Guide: [HOMEPAGE_HERO_BANNER_GUIDE.md](HOMEPAGE_HERO_BANNER_GUIDE.md).

**Banner object**
```json
{
  "isActive": true,
  "desktopImage": "/uploads/banners/1796766624875-e97ef3-winter.jpg",
  "mobileImage": "",
  "imageAlt": "Moisturiser jars on a cream background",
  "eyebrow": "Winter Offer",
  "heading": "Glow All Season Long",
  "headingHighlight": "Season",
  "description": "15% off every moisturiser this week.",
  "buttonLabel": "Shop the Offer",
  "buttonLink": "/shop?category=Moisturizer",
  "textAlign": "left",
  "textPosition": "left",
  "textColor": "#ffffff",
  "backgroundColor": "#1d1716",
  "overlayColor": "#1d1716",
  "overlayOpacity": 40,
  "buttonStyle": "light",
  "height": "tall"
}
```

| Field | Rule |
|---|---|
| `desktopImage`, `mobileImage` | `""` (no image) or an image path on this site: `/uploads/…` or `/images/…`, ending in .jpg/.jpeg/.png/.webp/.gif, no `..`. Upload first with `POST /api/admin/upload?folder=banners`. |
| `eyebrow` ≤ 60, `heading` ≤ 120, `headingHighlight` ≤ 40, `description` ≤ 400, `imageAlt` ≤ 140 | All optional. `headingHighlight` must appear in `heading`. |
| `buttonLabel` ≤ 40 + `buttonLink` ≤ 300 | Both empty (no button) or both filled. Link starts with `/` or `https://`. |
| `textAlign`, `textPosition` | `left` · `center` · `right` |
| `textColor`, `overlayColor` | `#rrggbb` |
| `backgroundColor` | `#rrggbb` or `""` (none) |
| `overlayOpacity` | Whole number 0–80 (percent) |
| `buttonStyle` | `wine` · `outline` · `gold` · `light` |
| `height` | `compact` · `standard` · `tall` · `full` |

### `GET /api/hero-banner`
Public. `200 { "banner": { …banner object… } }`, or `200 { "banner": null }` when the banner is hidden. Nothing about
a hidden banner is sent, so the homepage then shows no banner and no empty space.

### `GET /api/admin/hero-banner` 🔒
`200 { "banner": {…}, "isCustomized": true|false, "updatedAt": "…"|null, "defaults": {…original banner…} }` —
also returns the banner when it is hidden, so it can be edited.

### `PUT /api/admin/hero-banner` 🔒
**Body:** the banner object. Unknown fields (and `key`, `_id`) are ignored; colours are saved in lowercase.

| Code | Response |
|---|---|
| 200 | Same body as `GET /api/admin/hero-banner` (without `defaults`) |
| 400 | `{ "message": "…all problems…", "errors": ["Text colour must be a colour like #8b2f39.", …] }` — nothing is saved |
| 401 / 403 | Not logged in / not an admin (customer logins are refused) |

### `GET /api/admin/products`
All products, **including hidden ones** (`isActive: false`), sorted by `sortOrder` then newest.

**Response 200** — `{ "products": [ { …product fields… } ] }` (same fields as the public list, including the computed `minPrice` = cheapest size and `totalStock` = all sizes added up).

### `POST /api/admin/products`
Create a product. If `slug` is omitted, it is generated from the name (e.g. `"My New Serum"` → `my-new-serum`).

**Request (minimum required fields)**
```json
{
  "name": "My New Serum",
  "brand": "Skinora Lab",
  "category": "Serum",
  "routineStep": "Treat",
  "variants": [ { "label": "30ml", "price": 1250, "stock": 20 } ]
}
```
Optional fields: `discountPercent` (whole number 0–90, default 0; anything else → 400 `"The discount must be a whole number from 0 to 90 (0 = no discount)."`), `slug`, `featuredGroup` (`essentials`/`treatments`), `shortSummary`, `description`, `images` (array of URLs), `skinTypes`, `concerns`, `keyActives`, `benefits`, `howToUse`, `isBestSeller`, `isNewArrival`, `isFeatured`, `isActive` (default `true`), `sortOrder` (default `100`), and per variant `compareAtPrice`, `sku`.

| Code | Response |
|---|---|
| 201 | `{ "product": { …created product… } }` |
| 400 | `{ "message": "A product with that slug already exists" }` |
| 400 | Validation message, e.g. `"Please enter a category."` — `category` and `routineStep` may be new names (at most 40 characters, no comma) |
| 400 | Size problems, e.g. `"50ml: please enter the stock (0 if there is none)."` · `"50ml: the stock must be a whole number, 0 or more."` · `"50ml: this size is listed twice."` — an empty or invalid price / stock is refused, never saved as 0 |

### `PUT /api/admin/products/:id`
Update a product by its `_id`. Send only the fields to change (the admin dashboard sends the whole form). Validation rules are applied; `variants` are checked as in `POST`.

To give, change or remove only the discount, send `{ "discountPercent": 20 }` (or `0`); prices and stock stay as they are. Admin answers always show the **regular** prices.

Each variant may also carry `stockBefore` (the stock the edit form was opened with; never stored). If `stock` equals `stockBefore`, the **current** stock is kept, so orders placed while the form was open are not overwritten.

| Code | Response |
|---|---|
| 200 | `{ "product": { …updated product… } }` |
| 400 | Validation message (e.g. `"50ml: the price must be 0 or more."`) or `Invalid value for _id.` |
| 409 | The stock was changed in the form **and** by an order meanwhile. Nothing is saved; open the product again |
| 404 | `{ "message": "Product not found" }` |

### `DELETE /api/admin/categories/:name?moveTo=Serum`
Deletes a category: every product that has it gets the category `moveTo`. Products are not deleted.

| Code | Response |
|---|---|
| 200 | `{ "moved": 1 }` |
| 400 | `moveTo` is missing or is the same category |
| 404 | No product has this category |

### `DELETE /api/admin/products/:id`
Permanently deletes a product. (To hide a product without deleting it, update it with `"isActive": false`.)

| Code | Response |
|---|---|
| 200 | `{ "message": "Product deleted" }` |
| 404 | `{ "message": "Product not found" }` |

### `GET /api/admin/orders`
All orders, newest first.

**Query:** `status` (optional) — `Pending`, `Confirmed`, `Packed`, `Shipped`, `Delivered`, `Cancelled`, or `All`.

**Response 200** — `{ "orders": [ { …order fields as in POST /api/orders… } ] }`

Each order's `customer` field is filled in with the account that placed it: `{ "_id", "name", "email", "phone" }`. It is missing for orders placed before customer accounts existed, and `null` if that account was later deleted.

### `PATCH /api/admin/orders/:id/status`
Change an order's status.

**Request:** `{ "status": "Shipped" }` — one of `Pending`, `Confirmed`, `Packed`, `Shipped`, `Delivered`, `Cancelled`.

**Stock is kept in sync automatically:**
- changing an order **to** `Cancelled` returns its items' quantities to stock;
- changing a `Cancelled` order **back** to any other status takes the stock again (refused if there is not enough);
- other changes (e.g. `Pending → Shipped`) do not touch stock;
- repeated or simultaneous requests are safe: stock is returned (or taken again) only once.

| Code | Response |
|---|---|
| 200 | `{ "order": { …order with new status… } }` |
| 400 | `Invalid order status` · `Cannot reopen this order: not enough stock for <product> (<size>)` · `Invalid value for _id.` |
| 409 | `This order was just changed by someone else. Please refresh and try again.` |
| 404 | `{ "message": "Order not found" }` |

### `DELETE /api/admin/orders/:id`
Permanently deletes an order. Stock is **not** returned — cancel the order first if the items should go back to stock.

| Code | Response |
|---|---|
| 200 | `{ "message": "Order deleted" }` |
| 404 | `{ "message": "Order not found" }` |

### `GET /api/admin/messages`
**Response 200** — `{ "messages": [ { "_id", "name", "phone", "email", "subject", "message", "status", "createdAt", "updatedAt" } ] }` (newest first)

### `PATCH /api/admin/messages/:id`
**Request:** `{ "status": "Resolved" }` — any value other than `"Resolved"` sets the status back to `"New"`.

| Code | Response |
|---|---|
| 200 | `{ "message": { …updated contact message… } }` |
| 404 | `{ "message": "Message not found" }` |

### `DELETE /api/admin/messages/:id`
Permanently deletes one contact message.

| Code | Response |
|---|---|
| 200 | `{ "message": "Message deleted", "deletedCount": 1 }` |
| 400 | `{ "message": "Invalid value for _id." }` |
| 404 | `{ "message": "Message not found" }` |

### `DELETE /api/admin/messages?confirm=DELETE_ALL_MESSAGES`
Permanently deletes **all** contact messages. The `confirm` query parameter is required and must be exactly `DELETE_ALL_MESSAGES`, so the request cannot run by accident.

| Code | Response |
|---|---|
| 200 | `{ "message": "All messages deleted", "deletedCount": 3 }` (0 if there were none) |
| 400 | `{ "message": "To delete all messages, add ?confirm=DELETE_ALL_MESSAGES" }` — nothing deleted |

In the Admin Dashboard (Inbox tab) every deletion asks for confirmation first; *Delete all* asks twice (OK, then typing `DELETE`).

---

## Trying the API

**PowerShell**
```powershell
# Public: list serums, cheapest first
Invoke-RestMethod "http://localhost:5000/api/products?category=Serum&sort=price_asc"

# Admin: log in, then call a protected endpoint
$login = Invoke-RestMethod -Method Post -Uri "http://localhost:5000/api/auth/login" `
  -ContentType "application/json" `
  -Body (@{ email = "<admin email>"; password = "<admin password>" } | ConvertTo-Json)
Invoke-RestMethod "http://localhost:5000/api/admin/stats" -Headers @{ Authorization = "Bearer $($login.token)" }
```

**curl**
```bash
curl "http://localhost:5000/api/orders/track?orderNumber=SKN-1000657&phone=01712345678"
```

---

## Known limitations
- Order numbers are based on the current order count; deleting orders can, rarely, lead to a duplicate number and a failed order (500).
