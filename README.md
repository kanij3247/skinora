# SKINORA — Because Real Matters

**A full-stack MERN e-commerce website for skincare products, with Cash on Delivery checkout and an admin dashboard.**

| | |
|---|---|
| **Project type** | Full-stack web application (university project) |
| **Stack** | MongoDB · Express · React · Node.js (MERN) |
| **Author** | _Your name — Student ID — Course / Section_ |
| **Submitted** | _Date_ |

---

## 1. Project overview

Skinora is an online skincare shop for customers in Bangladesh. Customers can browse a catalogue of 20 skincare products, filter and search them, add items to a shopping bag, and place an order that is paid in cash on delivery or online (bKash, Nagad, Rocket, card) through SSLCOMMERZ — in test (sandbox) mode by default, so no real money is charged. Anyone can browse and fill the bag; to **place an order** the customer logs in or creates a free account (email or mobile + password). Customers then see all their orders and delivery progress under **My Account**, and their bag is saved to their account.

Shop staff use a password-protected **admin dashboard** to see sales figures, manage products (add / edit / delete, upload images), move orders through their delivery stages, and read contact messages.

---

## 2. Features

### Customer storefront
- **Homepage** — one large hero banner (image, text, button and design all set in the Admin Dashboard); hidden completely when switched off.
- **Shop page** — all products with filters (category, routine step, brand, skin type, concern, price range), 6 sort options, live result count and a "Clear all" button. Filters are kept in the page address so filtered views can be shared.
- **Search** — header search with live suggestions; full results page.
- **Product page** — image, size (variant) selector with live price and stock, quantity stepper, *Add to bag* / *Buy now*, ingredients, benefits, how to use, and related products.
- **Quick view & quick add** from any product card (with a size picker for multi-size products).
- **Shopping bag drawer** — change quantities (limited to available stock), remove items; the bag is remembered in the browser, and saved to the customer's account when logged in.
- **Customer accounts** — register (name, email, Bangladesh mobile, password) and log in with email **or** mobile; show/hide password; checkout asks visitors to log in or register and then brings them straight back to checkout with their bag intact (the guest bag is merged with the saved bag, without duplicates and within stock). **My Account**: profile, change password, my orders, order details with delivery progress, log out. See [docs/CUSTOMER_ACCOUNTS_GUIDE.md](docs/CUSTOMER_ACCOUNTS_GUIDE.md).
- **Checkout** inside the bag drawer (customer login required) — name, mobile number, delivery area (Inside Dhaka ৳70 / Outside Dhaka ৳120), address, optional note. Prices and stock are re-checked on the server.
- **Payment** — Cash on Delivery, or **Pay online** with SSLCOMMERZ (shown only when it is set up). Every online payment is confirmed with SSLCOMMERZ's Validation API before the order is marked Paid; a failed or cancelled payment cancels the order, returns the stock and keeps the bag. Result page `/payment/result`. See [docs/ONLINE_PAYMENT_GUIDE.md](docs/ONLINE_PAYMENT_GUIDE.md).
- **AI chat box "Ask Skinora"** — answers skincare and shop questions in Bangla or English with Google Gemini, and suggests only products from the database that are in stock. Shown only when `GEMINI_API_KEY` is set. See [docs/AI_CHAT_GUIDE.md](docs/AI_CHAT_GUIDE.md).
- **AI Report (admin)** — a weekly or monthly sales report in English or Bangla: the server calculates every number from the orders, Google Gemini writes the analysis and advice; can be printed or saved as PDF. Uses the same `GEMINI_API_KEY`.
- **Order confirmation** with order number and a link to the order in My Account; public **order tracking** by order number + phone still works.
- **Cancel an order** — customers can cancel their own order in My Account until it is packed; the items go back in stock.
- **Contact form**, About page, WhatsApp links, 404 page.
- **Responsive design** for phones, tablets and desktops (mobile menu, filter panel, two-column product grid).

### Admin dashboard (`/admin`)
- Secure login (bcrypt-hashed password, JSON Web Token sessions valid for 7 days).
- **Overview** — total revenue (excluding cancelled orders and unpaid online orders), total and pending orders, recent orders with payment status.
- **Low stock message** — a yellow message at the top of the dashboard lists every size with 2 or fewer left, with an *Update stock* link.
- **Products** — create, edit and delete products, sizes/prices/stock, badges (best seller, new, featured), image upload, and a **discount (%)** per product that can be given, changed or removed at any time.
- **Orders** — filter by status and move orders through *Pending → Confirmed → Packed → Shipped → Delivered* or *Cancelled*. Cancelling an order returns its items to stock automatically. Each order shows the customer account that placed it (name, email, mobile); older orders are marked as guest orders. A **Payment** column shows Cash on Delivery / Online, the payment status (Paid, Awaiting payment, Failed, Cancelled), method and SSLCOMMERZ references, and a **Check payment** button for online payments that are still waiting.
- **Homepage Hero Banner** — the single homepage banner: desktop and optional mobile image (upload, replace, remove), small label, heading, description, optional button, text alignment and position, colours, overlay, button style, height, show/hide, with a live desktop/mobile preview before publishing. See [docs/HOMEPAGE_HERO_BANNER_GUIDE.md](docs/HOMEPAGE_HERO_BANNER_GUIDE.md). (The older three-banner "Homepage Banners" editor is kept in the code but hidden from the dashboard.)
- **Product images** — several images per product with preview, main image, reorder, replace and remove.
- **Inbox** — contact messages (mark as resolved, delete one or all); every deletion asks for confirmation.

---

## 3. Technologies used

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **M**ongoDB | MongoDB Community Server (or MongoDB Atlas) | 8.x / 9.x | Database |
| | Mongoose | 8.24 | Data models and validation |
| **E**xpress | Express.js | 4.22 | REST API server |
| **R**eact | React + React DOM | 18.3 | User interface |
| | React Router | 6.30 | Page navigation |
| | Vite | 6.4 | Development server and production build |
| | lucide-react | 0.474 | Icons |
| **N**ode.js | Node.js | 20 or newer | JavaScript runtime |
| Security | jsonwebtoken, bcryptjs, express-rate-limit, cors | — | Login tokens, password hashing, request limits, allowed origins |
| Uploads | multer | 1.4 | Admin image uploads |
| Config | dotenv | 16.6 | Loads settings from `server/.env` |

---

## 4. Folder structure (summary)

```
Skinora/
├── client/                 FRONTEND – the website (React + Vite)
│   ├── public/images/      Built-in images
│   └── src/
│       ├── pages/          One file per page (HomePage, ShopProductListPage, ProductDetailPage, …)
│       ├── components/     WebsiteHeader, WebsiteFooter, ProductCard, ShoppingCartAndCheckout, …
│       ├── admin/          AdminDashboard and the admin screens
│       ├── context/        ShoppingCartContext (bag memory)
│       ├── api/            backendApi.js – every request to the server
│       └── styles/         website-design.css – all styling
├── server/                 BACKEND – the API (Node.js + Express)
│   ├── scripts/            reset-admin-password.js, check-sslcommerz.js, payment-simulator.js
│   └── src/
│       ├── index.js        Server start file
│       ├── database/       MongoDB connection, models, sample data
│       ├── routes/         API endpoints
│       ├── middleware/     Admin login check, image uploads
│       └── config/         Original homepage banner content
├── docs/
│   ├── MY_PROJECT_GUIDE.md Beginner guide: where everything is
│   ├── API.md              Every backend endpoint, with examples
│   ├── FOLDER_STRUCTURE.md Short folder overview
│   ├── IMAGE_MANAGEMENT.md How to change banner and product images
│   └── WINDOWS_AUTOSTART.md Starting Skinora automatically on Windows
├── scripts/windows/        Windows automatic start-up scripts
├── start-skinora.bat       Manual start (double-click)
├── Skinora.code-workspace  Open in VS Code for labelled sections
└── package.json            Shortcut scripts to install and run both parts
```

A beginner-friendly, file-by-file explanation is in **[docs/MY_PROJECT_GUIDE.md](docs/MY_PROJECT_GUIDE.md)**.
The full API reference is in **[docs/API.md](docs/API.md)**.
Changing images: **[docs/IMAGE_MANAGEMENT.md](docs/IMAGE_MANAGEMENT.md)** · Automatic start on Windows: **[docs/WINDOWS_AUTOSTART.md](docs/WINDOWS_AUTOSTART.md)**.

---

## 5. Installation

### 5.1 Requirements
- **Node.js 20 or newer** (includes npm) — <https://nodejs.org>
- **MongoDB** — either
  - **MongoDB Community Server** installed on your computer (recommended for running locally) — <https://www.mongodb.com/try/download/community>, or
  - a free **MongoDB Atlas** cloud database — <https://www.mongodb.com/atlas>
- **Git** (optional, to clone the project)

### 5.2 Get the code
```powershell
git clone <repository-url> Skinora
cd Skinora
```
(or unzip the submitted project folder and open a terminal in it)

### 5.3 Install dependencies
From the project root folder:
```powershell
npm run install:all
```
This installs the packages for both `server/` and `client/`.

### 5.4 Configure the backend
1. Copy the template:
   ```powershell
   Copy-Item server/.env.example server/.env
   ```
2. Open `server/.env` and fill in your own values:

| Setting | What to put |
|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/skinora` for local MongoDB, or your Atlas connection string |
| `JWT_SECRET` | **Required.** A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ADMIN_EMAIL` | Email for the admin account |
| `ADMIN_PASSWORD` | **Required on the first start.** Password for the admin account |
| `ADMIN_NAME` | Display name for the admin |
| `CLIENT_ORIGIN` | Frontend address, normally `http://localhost:5173` |
| `PORT` | API port, normally `5000` |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | *Optional.* Sandbox (test) values from developer.sslcommerz.com to switch on online payment. Leave empty for Cash on Delivery only. |
| `SSLCOMMERZ_IS_LIVE` | `false` (sandbox, no real money). Only `true` takes real money. |
| `SSLCOMMERZ_SIMULATOR`, `SSLCOMMERZ_SIMULATOR_STORE_ID`, `SSLCOMMERZ_SIMULATOR_STORE_PASSWORD` | *Optional.* Local payment **simulation** for demonstrations, not SSLCOMMERZ. Set by `npm run payment-simulator:on` / `:off` (see [ONLINE_PAYMENT_GUIDE](docs/ONLINE_PAYMENT_GUIDE.md), section G). |
| `SERVER_PUBLIC_URL` | Backend address for the payment return links, normally `http://localhost:5000` |
| `GEMINI_API_KEY` | *Optional.* Free key from aistudio.google.com/apikey for the AI chat box and the admin's AI Report. Empty = chat hidden, report without AI text. |
| `GEMINI_MODEL` | *Optional.* Another Gemini model name |

> `server/.env` contains private values and is **excluded from Git**. Never share or commit it.

---

## 6. Running the project

Make sure MongoDB is running (the Community Server installs as a Windows service that starts automatically), then open **two terminals** in the project root:

**Terminal 1 — backend API**
```powershell
npm run dev:server
```
Expected output ends with: `Skinora API listening on http://localhost:5000`

**Terminal 2 — frontend website**
```powershell
npm run dev:client
```
Then open **<http://localhost:5173>** in a browser.

### What happens on the first start
If the database is empty, the backend automatically adds:
- the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`,
- 20 sample skincare products,
- 3 sample orders and 1 contact message.

On later starts nothing is added or changed — existing data is kept.

### Admin dashboard
Open <http://localhost:5173/admin> and sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` you set in `server/.env` **before the first start**. (Changing them later does not change an account that already exists.)

### Useful scripts (run from the project root)

| Command | What it does |
|---|---|
| `npm run install:all` | Install backend and frontend packages |
| `npm run dev:server` | Start the backend in development mode (restarts when `server/src` changes) |
| `npm run dev:client` | Start the frontend development server on port 5173 |
| `npm run build` | Build the frontend for production into `client/dist/` |
| `npm start` | Start the backend in production mode; it also serves `client/dist/` if it exists |
| `npm run seed` | ⚠️ **Deletes all products** and re-inserts the 20 sample products. Do not run this on a database with real products. |

### Production build
```powershell
npm run build
npm start
```
Then open <http://localhost:5000> — the backend serves the built website and the API together.

---

## 7. Shopping flow

1. Browse the homepage or shop, filter / search, open a product.
2. Choose a size and quantity → **Add to bag** (or *Quick add* from a product card).
3. In the bag drawer adjust quantities → **Checkout**.
4. Enter delivery details, choose Inside / Outside Dhaka, choose **Cash on Delivery** or **Pay online** → **Place order** / **Pay securely** (online: pay on the SSLCOMMERZ page and come back to the result page).
5. Note the order number, then track it on **My Orders** (`/orders`) with the same phone number.

---

## 8. Security notes
- Admin and customer passwords are stored as bcrypt hashes; the API never returns them.
- Admin API routes require a valid admin JWT (`Authorization: Bearer <token>`). Customer tokens are separate (different audience and role) and are refused by admin routes; admin tokens are refused by customer routes.
- Placing an order requires a customer login, checked on the server — the order API cannot be used without one. Customers can only read their own profile and orders.
- Customer login (10 failed attempts / 15 min), registration (10 / hour) and password change are rate-limited.
- The server refuses to start if `JWT_SECRET` is missing.
- API requests are rate-limited (600 requests per 15 minutes per IP).
- Prices, stock and delivery fees are always recalculated on the server, so they cannot be changed from the browser.
- Online payments are never trusted from the browser: the backend confirms each one with SSLCOMMERZ (status, transaction ID, amount, currency). No card or wallet details reach Skinora. Store ID / password live only in `server/.env`.
- `server/.env`, `node_modules/` and uploaded files are excluded from Git (see `.gitignore`).

---

## 9. Known limitations / future work
- No "forgot password" by email/SMS yet (the site sends no emails or SMS). A customer who forgets their password needs the shop to help.
- Orders placed before customer accounts existed are not linked to any account (they still appear in the admin dashboard and in order tracking).
- Online payment uses the SSLCOMMERZ **sandbox** (test mode). Going live needs a real SSLCOMMERZ merchant account, an HTTPS website and, ideally, IPN (instant payment notification), which cannot reach `localhost`. Refunds are done in the SSLCOMMERZ merchant panel, not in Skinora.
- Privacy Policy and Terms pages are not written yet.
- The WhatsApp number in the client is a placeholder.
- Several products share the same sample photos.

---

## 10. Design reference
Layout inspired by **auroraparfumbd.com**, adapted for skincare:
- colour palette: wine `#8b2f39`, blush `#f8ede7`, espresso `#1d1716`;
- font: Poppins everywhere (files in `client/public/fonts`, weights explained in `client/src/styles/poppins-font.css`);
- announcement bar, sticky header with mega-menus, checkout inside the bag drawer.

Product names refer to real skincare brands for realistic sample data only; prices and descriptions are illustrative.
