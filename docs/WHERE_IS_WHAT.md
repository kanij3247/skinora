# Skinora — Where Is What? (Quick Reference)

One-line answers.
`file:42` = line 42 (checked 4 December 2026; lines may shift after edits — search for the name instead).

**First rule:** prices, stock, products, images and banners are changed in the **Admin Dashboard** (`http://localhost:5173/admin`), not in code.

---

## Website pages

| What | Where |
|---|---|
| Site map (which page for which address) | `client/src/App.jsx:58-68` |
| Where React starts | `client/src/main.jsx` |
| Homepage | `client/src/pages/HomePage.jsx` (loads the hero banner) + `client/src/components/HomepageHeroBanner.jsx` (draws it) |
| Shop page, filters, sorting | `client/src/pages/ShopProductListPage.jsx` |
| Product details page | `client/src/pages/ProductDetailPage.jsx` |
| Order tracking page (+ shipping / returns / FAQ text) | `client/src/pages/OrderTrackingPage.jsx` |
| Contact page | `client/src/pages/ContactPage.jsx` |
| About page | `client/src/pages/AboutPage.jsx` |
| Customer log in / create account | `client/src/pages/CustomerLoginPage.jsx` (`/login`), `CustomerRegisterPage.jsx` (`/register`) |
| My Account (profile, my orders, order details) | `client/src/pages/CustomerAccountPage.jsx` (`/account...`) |
| 404 "Page not found" | `client/src/App.jsx:35` (`NotFoundPage`) |

## Shared parts of every page

| What | Where |
|---|---|
| Header, menus, mega-menus, mobile menu | `client/src/components/WebsiteHeader.jsx` |
| Announcement bar text | `client/src/components/WebsiteHeader.jsx:7-11` (`ANNOUNCEMENTS`) |
| Logo text | `WebsiteHeader.jsx:114-117`; footer `WebsiteFooter.jsx:59` |
| Search box and live suggestions | `WebsiteHeader.jsx:36, 66-82`; search logic on the server `server/src/routes/productRoutes.js:116-131` |
| Footer and footer links | `client/src/components/WebsiteFooter.jsx` |
| Product card (tile) | `client/src/components/ProductCard.jsx` |
| Quick view pop-up | `client/src/components/ProductQuickView.jsx` |
| Bag drawer + checkout + order confirmation | `client/src/components/ShoppingCartAndCheckout.jsx` |
| Who is logged in (customer) | `client/src/context/CustomerAuthContext.jsx` — token key `skinora_customer_token` |
| After login: merge bag, go back to checkout | `client/src/hooks/useFinishCustomerLogin.js` |
| "Log in to check out" (Checkout button) | `ShoppingCartAndCheckout.jsx` (`startCheckout`, `goToLogin`) |
| Bag memory (add, remove, quantities, totals) | `client/src/context/ShoppingCartContext.jsx` (`addToBag` 54, `updateItemQty` 127) |
| Colours and fonts | `client/src/styles/website-design.css:1-32` (`:root`) |
| All other styling | `client/src/styles/website-design.css` |
| Built-in images | `client/public/images/` |
| Uploaded images | `server/uploads/products/`, `server/uploads/banners/` |

## Admin

| What | Where |
|---|---|
| Admin page (login, tabs, overview, products, orders, inbox) | `client/src/admin/AdminDashboard.jsx` |
| Admin login check (frontend) | `AdminDashboard.jsx:130` (`handleLogin`), token key `skinora_admin_token` |
| Admin login (backend) | `server/src/routes/adminLoginRoutes.js:8` |
| The "lock" on all admin routes | `server/src/middleware/adminAuthentication.js` (`requireAdmin`) + `server/src/routes/adminDashboardRoutes.js:12` |
| Dashboard numbers (revenue, orders) | `server/src/routes/adminDashboardRoutes.js:20` |
| Product add / edit / delete | Frontend `AdminDashboard.jsx:192, 225`; backend `adminDashboardRoutes.js:73, 92, 107` |
| Product image editor | `client/src/admin/ProductImageManagement.jsx` |
| Image upload (server) | `server/src/middleware/imageUpload.js:77` |
| **Homepage Hero Banner** editor | `client/src/admin/HeroBannerManagement.jsx`; backend `server/src/routes/heroBannerRoutes.js`, model `HeroBanner.js` |
| Older 3-banner editor (tab hidden) | `client/src/admin/HomepageBannerManagement.jsx`; backend `server/src/routes/homepageBannerRoutes.js` |
| Order list and status change | Frontend `AdminDashboard.jsx:548, 306`; backend `adminDashboardRoutes.js:119, 132` |
| Customer messages (Inbox) | Frontend `AdminDashboard.jsx:709`; backend `adminDashboardRoutes.js:227-282` |
| Customer account shown on each order | `AdminDashboard.jsx` (`admin-account-line`); backend `adminDashboardRoutes.js` (`populate('customer'...)`) |
| Reset the admin password | Run `npm run reset-admin-password` (`server/scripts/reset-admin-password.js`) |
| Check the SSLCOMMERZ sandbox connection | Run `npm run check-payment` (`server/scripts/check-sslcommerz.js`) |
| Switch the local payment simulation on / off | `npm run payment-simulator:on` / `:off`. Code: `server/src/routes/paymentSimulatorRoutes.js` |

## Prices, stock, orders

| What | Where |
|---|---|
| **Product prices and stock** | Database (each product's `variants`). Change in **Admin → Products → Edit**. Shape: `server/src/database/models/Product.js:3-12` |
| **Delivery fee (real)** | `server/src/routes/orderRoutes.js:12` (`DELIVERY_FEES`) |
| Delivery fee (display only) | `ShoppingCartAndCheckout.jsx:80` and texts listed in the main guide, Part 8 task 11 |
| **Checkout (browser)** | `ShoppingCartAndCheckout.jsx:83` (`handlePlaceOrder`) |
| Payment method choice (Cash on Delivery / Pay online) | `ShoppingCartAndCheckout.jsx` — `paymentMethod`, `onlineAvailable` (asks `GET /api/payments/config`) |
| **Order creation (server)** | `server/src/routes/orderRoutes.js` — `router.post('/', requireCustomer, …)`: customer login required, order linked to the customer |
| Price re-check on the server | `orderRoutes.js` inside `router.post('/')`: every product is reloaded from the database |
| Stock check and reduction | `orderRoutes.js` — the `needs` map (from line 56) and `undoStock` |
| Order cancelled by the admin | `server/src/routes/adminDashboardRoutes.js` — `router.patch('/orders/:id/status'` |
| **Order cancelled by the customer** | Button: `client/src/pages/CustomerAccountPage.jsx` (`cancelOrder`). Server: `server/src/routes/customerAccountRoutes.js` — `router.post('/orders/:orderNumber/cancel'`. Allowed statuses: `CUSTOMER_CAN_CANCEL` in `orderStockService.js` |
| **Low stock message (admin)** | Limit (2): `LOW_STOCK_AT` in `server/src/routes/adminDashboardRoutes.js`. Message: `low-stock-alert` in `client/src/admin/AdminDashboard.jsx` |
| Order number format | `orderRoutes.js:17` (`generateOrderNumber`) |
| Order tracking (server) | `orderRoutes.js:222` |
| **Online payment start** (online orders) | `orderRoutes.js` — `if (payOnline)` → `initPayment` in `server/src/services/sslcommerzService.js` |
| **Online payment check** (return links, Validation API, admin check) | `server/src/routes/paymentRoutes.js` (`markPaid`, `markUnsuccessful`, `confirmFromGateway`) |
| SSLCOMMERZ settings (Store ID, sandbox/live) | `server/.env` — `SSLCOMMERZ_*`, `SERVER_PUBLIC_URL` (template in `server/.env.example`) |
| Payment result page | `client/src/pages/PaymentResultPage.jsx` (`/payment/result`) |
| Payment badges / labels | `client/src/utils/paymentHelpers.jsx` (`paymentInfo`, `PaymentBadge`) |
| Take / return the stock of an order (order, cancel, failed payment, reopen) | `server/src/services/orderStockService.js` (`takeStock`, `cancelOrder`, `reopenOrder`) |
| Check and save product prices and stock | `server/src/services/productSaveService.js` |
| Product discounts (price to pay, rounding, checks) | `server/src/services/productPricing.js`; admin box and **% Discount** button in `client/src/admin/AdminDashboard.jsx`; crossed-out price in `client/src/components/WasPrice.jsx` and `ProductCard.jsx` |

## Backend and database

| What | Where |
|---|---|
| Server start file | `server/src/index.js` |
| Port (5000) | `server/src/index.js:34` (value from `PORT` in `server/.env`) |
| All API addresses (mounting) | `server/src/index.js:71-80` |
| **Database connection** | `server/src/database/databaseConnection.js` (`connectDB`, line 3); address from `MONGODB_URI` in `server/.env` |
| Private settings | `server/.env` (never share) — template `server/.env.example` |
| First-start setup (admin + sample data if empty) | `server/src/database/sampleData.js:504` (`ensureSeeded`) |
| Data shapes (models) | `server/src/database/models/` — Product, Order, User, ContactMessage, Banner, HeroBanner |
| Product list + filters + sorting API | `server/src/routes/productRoutes.js:60` |
| One product API | `server/src/routes/productRoutes.js:166` |
| **Customer accounts API** (register, login, profile, saved bag, my orders) | `server/src/routes/customerAccountRoutes.js` |
| Customer login check | `server/src/middleware/customerAuthentication.js` (`requireCustomer`, `signCustomerToken`) |
| Email / mobile / password rules | `server/src/config/customerValidation.js` |
| Saved bag checks (prices, stock, duplicates) | `server/src/services/customerCartService.js` (`normalizeCart`) |
| Login / register rate limits | `customerAccountRoutes.js` (`loginLimiter`, `registerLimiter`, `passwordLimiter`) |
| Contact form API | `server/src/routes/contactRoutes.js` |
| **AI chat box "Ask Skinora"** (Google Gemini) | Box: `client/src/components/AiChatBox.jsx`; rules and Gemini call: `server/src/services/aiChatService.js`; address: `server/src/routes/aiChatRoutes.js`; guide: `docs/AI_CHAT_GUIDE.md` |
| **AI Report** in the admin dashboard | Tab: `client/src/admin/SalesReport.jsx`; numbers and AI text: `server/src/services/salesReportService.js`; address: `POST /api/admin/ai-report` in `server/src/routes/adminDashboardRoutes.js` |
| Error handler | `server/src/index.js:86-103` |
| Rate limit, CORS | `server/src/index.js:33-49` |
| Original homepage hero banner | `server/src/config/heroBannerDefaults.js` |
| Original banner content (older 3 banners) | `server/src/config/homepageBannerDefaults.js` |
| Safe link / image rules | `server/src/config/validationRules.js` |

## Frontend ↔ backend link

| What | Where |
|---|---|
| **Every API call from the website** | `client/src/api/backendApi.js` (`request` line 7, `api` line 32, `api.admin` line 80) |
| Proxy from port 5173 to 5000 | `client/vite.config.js:8-17` |
| API reference with examples | `docs/API.md` |
| API table (method, purpose, file, auth) | Main guide, Part 9 |

## Start-up and tools

| What | Where |
|---|---|
| Install everything | `npm run install:all` (root `package.json`) |
| Start backend / frontend by hand | `npm run dev:server` / `npm run dev:client` |
| Manual start (double-click) | `start-skinora.bat` |
| Automatic start at Windows log-in | `scripts/windows/skinora-autostart.ps1` — guide `docs/WINDOWS_AUTOSTART.md` |
| What Git ignores | `.gitignore` |
| VS Code layout | `Skinora.code-workspace` |
| ⚠️ Deletes all products | `npm run seed` — **do not run on real data** |

## Text you may want to change (code)

| Text | Where |
|---|---|
| WhatsApp number (placeholder `8801900000000`) | `ShoppingCartAndCheckout.jsx:86`, `WebsiteFooter.jsx:77`, `ContactPage.jsx:34`, `ProductDetailPage.jsx:223` |
| Contact form topics | `client/src/pages/ContactPage.jsx:120-123` |
| Header menu links | `WebsiteHeader.jsx:120-175` (top menu), `177-293` (mega-menus), `365` onwards (mobile menu) |
| Footer links | `WebsiteFooter.jsx:87-136` |
| Shop "pill" links | `ShopProductListPage.jsx:7` (`SUB_NAV_PILLS`) |
| Product categories allowed | `server/src/database/models/Product.js:22-31` **and** `client/src/admin/AdminDashboard.jsx:25` |

## Other guides

| Guide | About |
|---|---|
| `README.md` | Overview, installation, running |
| `docs/MY_PROJECT_GUIDE.md` | Beginner guide to every folder and file |
| `docs/API.md` | Every endpoint with examples |
| `docs/FOLDER_STRUCTURE.md` | Short folder tree |
| `docs/HOMEPAGE_HERO_BANNER_GUIDE.md` | Managing the homepage hero banner |
| `docs/ONLINE_PAYMENT_GUIDE.md` | Online payment with SSLCOMMERZ (sandbox setup, what customers and admins see) |
| `docs/AI_CHAT_GUIDE.md` | The AI chat box: how it works, settings, common changes |
| `docs/IMAGE_MANAGEMENT.md` | Changing banner and product images |
| `docs/CUSTOMER_ACCOUNTS_GUIDE.md` | Customer registration, login, checkout protection, saved bag, My Account |
| `docs/WINDOWS_AUTOSTART.md` | Automatic start on Windows |
