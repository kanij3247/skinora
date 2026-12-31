# My Skinora Project Guide

A beginner-friendly map of the Skinora website: what every folder and file does, where to find each
feature, and how to move around the project in VS Code.

> **Good news:** your project has only about **60 files of your own**. The "hundreds of folders" you saw are
> `node_modules` — about **7,800 downloaded library files** that you never need to open. They are now hidden in VS Code.

---

## 1. Open the project the easy way

1. Start **VS Code**.
2. **File → Open Workspace from File…** → choose `C:\Users\user\Desktop\Skinora\Skinora.code-workspace`.
3. The Explorer (left side) now shows four labelled sections:

| Section in VS Code | Real folder | What it is |
|---|---|---|
| 📘 **1. START HERE — Project guide & documentation** | `docs/` | This guide and the other help documents |
| 🛍️ **2. FRONTEND — Customer website + Admin dashboard** | `client/` | Everything you see in the browser |
| ⚙️ **3. BACKEND — Server, API & Database** | `server/` | The program behind the website: data, orders, logins, uploads |
| 🗂️ **4. PROJECT ROOT — README, Windows startup scripts, settings** | `Skinora/` (top folder) | README, `start-skinora.bat`, `scripts/windows/`, shared settings |

(You can still use **File → Open Folder…** on `Skinora` — dependency folders are hidden there too, just without the labels.)

---

## 2. The big picture

```
   YOUR BROWSER  (http://localhost:5173)
        │  shows pages from…
        ▼
   FRONTEND  client/            React website: pages, cart, checkout, admin dashboard
        │  asks for data at /api/…
        ▼
   BACKEND   server/            Express server (http://localhost:5000): checks requests, saves orders,
        │                       handles admin login and image uploads
        ▼
   DATABASE  MongoDB            Products, prices, stock, orders, banners, messages, admin account
                                (stored by the MongoDB program on your laptop — not in the project folder)
```

- **Frontend** = what customers and the admin *see and click*.
- **Backend** = the *rules and data handling* (prices are always checked here, so nobody can change them in the browser).
- **Database** = where everything is *stored*.

---

## 3. Main folders

### Frontend — `client/`

| Folder / file | Purpose |
|---|---|
| `client/src/pages/` | **Website pages** — one file per page of the customer website |
| `client/src/components/` | **Website components** — reusable parts used on many pages (header, footer, cart, product card) |
| `client/src/admin/` | **Admin dashboard** — all admin screens |
| `client/src/context/` | **Shopping cart memory** and **customer login memory** — remembers the bag and who is logged in, across pages |
| `client/src/api/` | **Connection to the backend** — every request the website sends to the server |
| `client/src/styles/` | **Styles and design** — all colours, fonts, spacing and mobile layout |
| `client/src/utils/` | **Shared helpers** — customer account checks (email, mobile, password) and payment status labels |
| `client/src/hooks/` | Small React helpers — `useFinishCustomerLogin.js` (what happens right after a customer logs in or registers) |
| `client/public/images/` | **Built-in website images** (banner and sample product photos) |
| `client/index.html` | The single HTML page the React website runs inside (also sets the browser tab title) |
| `client/vite.config.js` | Settings for Vite, the tool that runs the website on port 5173 and forwards `/api` to the backend |
| `client/package.json` | List of frontend libraries and commands (`dev`, `build`) |

### Backend — `server/`

| Folder / file | Purpose |
|---|---|
| `server/src/index.js` | **The server's start file** — sets everything up and starts listening on port 5000 |
| `server/src/database/` | **Database** — the MongoDB connection, the data models and the sample data |
| `server/src/database/models/` | **Data models** — what a Product, Order, Banner, User and Message look like |
| `server/src/routes/` | **API routes** — what happens for each `/api/...` address |
| `server/src/middleware/` | **Checks that run before routes** — admin login check and image upload handling |
| `server/src/services/` | **Business rules** — the saved bag, order stock, product discounts, online payment and the AI chat |
| `server/src/config/` | **Settings** — original content of the homepage banners, shared validation rules |
| `server/scripts/` | **Helper tools** — reset the admin password |
| `server/uploads/` | **Uploaded images** — `products/` and `banners/` (not in Git — back it up yourself) |
| `server/.env` | **Private settings** — database address, secret key, admin account (never share, not in Git) |
| `server/.env.example` | Safe template of `.env` with placeholders |
| `server/package.json` | List of backend libraries and commands (`dev`, `start`, `reset-admin-password`, `seed`) |

### Project root — `Skinora/`

| Folder / file | Purpose |
|---|---|
| `docs/` | **Documentation** (this guide, API reference, image guide, Windows startup guide) |
| `scripts/windows/` | **Windows automatic startup scripts** |
| `start-skinora.bat` | **Manual start** — double-click to start the website |
| `logs/` | Messages written by the automatic startup and the hidden servers (not in Git) |
| `package.json` | Shortcut commands for the whole project (`npm run dev:server`, `npm run dev:client`, …) |
| `README.md` | Project overview, features and installation steps |
| `Skinora.code-workspace` | Opens the project in VS Code with the labelled sections |
| `.vscode/settings.json` | Hides `node_modules`, protects dependency files, keeps search tidy |
| `.gitignore` | Tells Git which files must never be saved (`.env`, `node_modules`, uploads, logs) |

---

## 4. Every important source file

### 4.1 Frontend start files (`client/src/`)

| File | What it does |
|---|---|
| `main.jsx` | The very first file that runs: loads the design (`website-design.css`) and starts the app. You rarely change it. |
| `App.jsx` | The **site map**: which page shows for which address (`/`, `/shop`, `/product/...`, `/admin`, …), plus the header, footer, cart drawer and pop-ups that appear on every page. |

### 4.2 Website pages (`client/src/pages/`)

| File | Address | What it shows |
|---|---|---|
| `HomePage.jsx` | `/` | The **homepage**: the one hero banner set in Admin → Homepage Hero Banner (nothing at all when the banner is hidden) |
| `ShopProductListPage.jsx` | `/shop` | The **shop / product list** with filters, sorting, category buttons and search results |
| `ProductDetailPage.jsx` | `/product/<name>` | **One product**: images, sizes, price, stock, add to bag, ingredients, related products |
| `OrderTrackingPage.jsx` | `/orders` | **Track an order** (order number + phone) and delivery/returns/FAQ help |
| `ContactPage.jsx` | `/contact` | **Contact form** and WhatsApp button |
| `AboutPage.jsx` | `/about` | **About Skinora** story |
| `CustomerLoginPage.jsx` | `/login` | **Customer log in** with email or mobile number + password (Show/Hide password) |
| `CustomerRegisterPage.jsx` | `/register` | **Create an account**: name, email, mobile, password, confirm password |
| `CustomerAccountPage.jsx` | `/account`, `/account/orders`, `/account/orders/<number>` | **My Account**: profile + change password, my orders (with payment status), one order with delivery progress, log out |
| `PaymentResultPage.jsx` | `/payment/result` | **After an online payment**: paid / failed / cancelled / still checking (reads the real status from the server) |

### 4.3 Website components (`client/src/components/`)

| File | What it does |
|---|---|
| `WebsiteHeader.jsx` | Top of every page: announcement bar, logo, menus (Shop / Categories / Concerns), **search**, order-tracking and **bag** icons, mobile menu |
| `WebsiteFooter.jsx` | Bottom of every page: logo, links, WhatsApp (the newsletter sign-up was removed on 18 Dec 2026) |
| `ProductCard.jsx` | One product tile in a grid: picture, badges, name, price, *Quick view*, *Quick add* |
| `ProductQuickView.jsx` | Pop-up with product details and *Add to bag* without leaving the page |
| `CustomerAuthParts.jsx` | Shared pieces of the login / register pages: the two-column layout, password box with Show/Hide, error messages |
| `HomepageHeroBanner.jsx` | Draws the **homepage hero banner** (image, overlay, text, button). Used by the homepage and by the admin preview |
| `ShoppingCartAndCheckout.jsx` | The **shopping bag** that slides in from the right, the **checkout form** (Cash on Delivery or Pay online) and the **order confirmation** |

### 4.4 Shopping cart memory (`client/src/context/`)

| File | What it does |
|---|---|
| `CustomerAuthContext.jsx` | Remembers **which customer is logged in** (token in the browser, key `skinora_customer_token`), and offers log in, register and log out to every page |
| `ShoppingCartContext.jsx` | Remembers the **bag** (add, change quantity, remove, totals — saved in the browser), whether the bag drawer is open, the quick-view product and short messages ("Added to bag"). Also contains `formatTaka()` which writes prices like ৳1,290. |

### 4.5 Connection to the backend (`client/src/api/`)

| File | What it does |
|---|---|
| `backendApi.js` | **Every request** the website makes to the server, one function each: `getProducts`, `createOrder`, `trackOrder`, `login`, `admin.updateProduct`, `admin.uploadImage`, `admin.updateBanner`, … |

### 4.6 Admin dashboard (`client/src/admin/`)

| File | What it does |
|---|---|
| `AdminDashboard.jsx` | The whole **admin area** at `/admin`: login form and the tabs **Overview**, **Products** (add / edit / delete, prices, stock), **Orders** (status changes), **Homepage Hero Banner**, **Inbox** (the older **Homepage Banners** tab is hidden) |
| `HeroBannerManagement.jsx` | The **Homepage Hero Banner** tab: images, text, button, design, show/hide, live desktop/mobile preview, save |
| `HomepageBannerManagement.jsx` | The older **Homepage Banners** editor (three banners). Kept for later, but its tab is hidden (`SHOW_HOMEPAGE_BANNERS_TAB` in `AdminDashboard.jsx`) |
| `ProductImageManagement.jsx` | The **Product Images** area inside Add/Edit Product: several images, main image, reorder, replace, remove |
| `imageUploadHelpers.js` | Checks images before upload (format, 5 MB limit, pixel size advice) |
| `SingleImagePicker.jsx` | One picture with preview (choose, keep old, remove) used by the hero banner |
| `adminFormParts.jsx` | Shared form pieces: heading fields, messages, Save / Discard / Restore buttons |

### 4.7 Styles and design (`client/src/styles/`)

| File | What it does |
|---|---|
| `website-design.css` | **All the design**: colours (wine `#8b2f39`, blush, espresso), fonts, buttons, product cards, header, cart drawer, admin screens and all mobile/tablet layouts. The colour names are at the top (`--wine`, `--blush`, …). |

### 4.8 Backend start file (`server/src/`)

| File | What it does |
|---|---|
| `index.js` | Starts the server: reads `.env`, checks the secret key, allows the website to call it, limits too many requests, serves uploaded images (`/uploads/...`), connects all API routes, connects to MongoDB, creates the first admin and sample products only if the database is empty, then listens on port 5000. |

### 4.9 Database (`server/src/database/`)

| File | What it does |
|---|---|
| `databaseConnection.js` | **Connects to MongoDB** using `MONGODB_URI` from `server/.env` |
| `sampleData.js` | The 20 original sample products, and the first-start setup (creates the admin account and sample data **only when the database is empty**). ⚠️ Running it directly with `npm run seed` **deletes all products** — don't. |
| `models/Product.js` | What a **product** contains: name, brand, category, description, **images**, **sizes with price and stock**, skin types, concerns, badges, visible/hidden |
| `models/Order.js` | What an **order** contains: order number, the **customer account** that placed it, name, phone, address, items, totals, delivery fee, payment method + **payment status** (Unpaid / Pending / Paid / Failed / Cancelled, with SSLCOMMERZ references for online payments), delivery status |
| `models/Banner.js` | What a **homepage banner** contains: heading, text, buttons, 2 image paths, shown/hidden |
| `models/User.js` | **Accounts** — admins (`role: admin`) and customers (`role: customer`): name, email, mobile, encrypted password, and a customer's saved bag |
| `models/ContactMessage.js` | A **contact form** message |

### 4.10 API routes (`server/src/routes/`)

| File | Addresses | What it handles |
|---|---|---|
| `productRoutes.js` | `/api/products` | Product list (filters, search, sorting) and one product |
| `customerAccountRoutes.js` | `/api/customer` | **Customer accounts**: register, log in, profile, change password, saved bag, my orders |
| `orderRoutes.js` | `/api/orders` | **Placing orders** — only for logged-in customers (checks details, real prices and stock, reduces stock, adds delivery fee; starts the SSLCOMMERZ payment for online orders) and **order tracking** |
| `paymentRoutes.js` | `/api/payments`, `/api/admin/payments` | **Online payment**: is it switched on, the SSLCOMMERZ return links (every payment is confirmed with SSLCOMMERZ), and the admin **Check payment** button |
| `paymentSimulatorRoutes.js` | `/sslcommerz-simulator` | **Local payment simulation** for demonstrations (not SSLCOMMERZ). Pages: `services/paymentSimulatorPages.js`, data: `models/SimulatedPayment.js` |
| `contactRoutes.js` | `/api/public` | Contact form (the newsletter and subscriber features were removed on 18 Dec 2026) |
| `aiChatRoutes.js` | `/api/ai` | **AI chat box** "Ask Skinora". The rules and the call to Google Gemini are in `services/aiChatService.js` |
| `homepageBannerRoutes.js` | `/api/banners`, `/api/admin/banners` | Homepage banners for the website, and saving them from the dashboard |
| `adminLoginRoutes.js` | `/api/auth` | **Admin login** (gives a login token) and "who is logged in" |
| `adminDashboardRoutes.js` | `/api/admin` | Everything only an admin may do: dashboard figures, image upload, products, orders and stock, messages |

### 4.11 Checks before routes (`server/src/middleware/`)

| File | What it does |
|---|---|
| `adminAuthentication.js` | **Admin login check** — every `/api/admin/...` request must carry a valid login token, otherwise it is refused |
| `customerAuthentication.js` | **Customer login check** — used by `/api/customer/...` and by placing an order; admin tokens are not accepted here |
| `imageUpload.js` | **Image uploads** — saves into `server/uploads/products/` or `banners/`, allows only real JPG/PNG/WebP/GIF images up to 5 MB |

### 4.12 Settings and tools

| File | What it does |
|---|---|
| `server/src/config/homepageBannerDefaults.js` | The **original** text and images of the 3 homepage banners (used until you save a banner, and for "Restore original") |
| `server/src/config/validationRules.js` | Shared checks for safe links and image paths |
| `server/src/config/customerValidation.js` | Customer checks: email format, Bangladesh mobile number (`01XXXXXXXXX`), password strength, name |
| `server/src/services/sslcommerzService.js` | Talks to **SSLCOMMERZ**: start a payment, Validation API, find payments by transaction id. Settings from `SSLCOMMERZ_*` in `server/.env` |
| `server/src/services/orderStockService.js` | The stock of **orders**: takes it when an order is placed, returns it once when the order is cancelled or the payment fails, takes it again when an order is reopened |
| `server/src/services/productSaveService.js` | Checks prices and stock typed in Admin → Products, and saves them without overwriting orders placed meanwhile |
| `server/src/services/customerCartService.js` | Checks a customer's saved bag against the database: real prices, stock limits, no duplicate lines |
| `server/scripts/reset-admin-password.js` | Safely **reset the admin password** (`npm run reset-admin-password`) |
| `server/scripts/check-sslcommerz.js` | Checks the SSLCOMMERZ **sandbox** connection (`npm run check-payment`). Creates no order, uses no database |
| `server/scripts/payment-simulator.js` | Switches the local payment simulation on / off (`npm run payment-simulator:on` / `:off`) |

### 4.13 Windows startup (`scripts/windows/` and project root)

| File | What it does |
|---|---|
| `start-skinora.bat` | **Double-click** to start the website manually in two windows |
| `scripts/windows/skinora-autostart.ps1` | Runs hidden at Windows sign-in: waits for MongoDB, starts the backend and frontend (never twice) |
| `scripts/windows/skinora-autostart-setup.ps1` | Turn automatic start **on/off**, check **status**, **start** or **stop** the servers |

---

## 5. "Where is …?" — quick answers

| # | Question | Answer |
|---|---|---|
| 1 | **Homepage code** | `client/src/pages/HomePage.jsx` |
| 2 | **Homepage banner images** | Change them in **Admin → Homepage Banners** (saved in the database). Original banners: `server/src/config/homepageBannerDefaults.js`. Full details: [IMAGE_MANAGEMENT.md](IMAGE_MANAGEMENT.md). |
| 3 | **Product images** | Uploaded ones: `server/uploads/products/` (and older uploads directly in `server/uploads/`). Built-in ones: `client/public/images/`. Which image a product uses is saved in the database — change it in **Admin → Products → edit**. |
| 4 | **Product names, prices and stock** | Stored in the **database**; change them in **Admin → Products** (code: `client/src/admin/AdminDashboard.jsx`, saved by `server/src/routes/adminDashboardRoutes.js`, structure in `server/src/database/models/Product.js`). The original sample list is in `server/src/database/sampleData.js`. |
| 5 | **Shopping cart** | Screen: `client/src/components/ShoppingCartAndCheckout.jsx`. Memory (items, totals): `client/src/context/ShoppingCartContext.jsx`. |
| 6 | **Checkout and order processing** | Checkout form: `client/src/components/ShoppingCartAndCheckout.jsx`. Order rules (prices, stock, delivery fee, order number): `server/src/routes/orderRoutes.js`. Order tracking page: `client/src/pages/OrderTrackingPage.jsx`. |
| 6a | **Online payment (SSLCOMMERZ)** | Guide: [ONLINE_PAYMENT_GUIDE.md](ONLINE_PAYMENT_GUIDE.md). Settings: `SSLCOMMERZ_*` in `server/.env`. Code: `server/src/services/sslcommerzService.js`, `server/src/routes/paymentRoutes.js`, `client/src/pages/PaymentResultPage.jsx`, `client/src/utils/paymentHelpers.jsx` |
| 6b | **AI chat box (Google Gemini)** | Guide: [AI_CHAT_GUIDE.md](AI_CHAT_GUIDE.md). Setting: `GEMINI_API_KEY` in `server/.env`. Code: `client/src/components/AiChatBox.jsx`, `server/src/services/aiChatService.js`, `server/src/routes/aiChatRoutes.js` |
| 6c | **AI Report** (weekly / monthly sales report in the admin dashboard) | Code: `client/src/admin/SalesReport.jsx`, `server/src/services/salesReportService.js`. Uses the same `GEMINI_API_KEY` |
| 7 | **Admin dashboard** | `client/src/admin/` — start with `AdminDashboard.jsx` |
| 8 | **Backend API routes** | `server/src/routes/` — the full list is in [API.md](API.md) |
| 9 | **MongoDB connection** | `server/src/database/databaseConnection.js` (the address itself is `MONGODB_URI` in `server/.env`) |
| 10a | **Customer accounts (login / register / My Account)** | Pages: `client/src/pages/Customer*.jsx`. Server: `server/src/routes/customerAccountRoutes.js`. Full explanation: [CUSTOMER_ACCOUNTS_GUIDE.md](CUSTOMER_ACCOUNTS_GUIDE.md) |
| 10 | **Authentication (admin login)** | Login: `server/src/routes/adminLoginRoutes.js`. Login check for admin requests: `server/src/middleware/adminAuthentication.js`. Login screen: top of `client/src/admin/AdminDashboard.jsx`. Password reset: `server/scripts/reset-admin-password.js`. |
| 11 | **CSS and website design** | `client/src/styles/website-design.css` (colours at the top). Fonts are loaded in `client/index.html`. |
| 12 | **Windows automatic startup** | `scripts/windows/` (and `start-skinora.bat` for manual start). Guide: [WINDOWS_AUTOSTART.md](WINDOWS_AUTOSTART.md) |
| 13 | **Delivery fees (৳70 / ৳120)** | Calculated in `server/src/routes/orderRoutes.js` (`DELIVERY_FEES`); shown in `ShoppingCartAndCheckout.jsx` |
| 14 | **Menus and navigation links** | `client/src/components/WebsiteHeader.jsx` (top) and `WebsiteFooter.jsx` (bottom); page addresses in `client/src/App.jsx` |
| 16 | **WhatsApp number** | Currently written in `WebsiteFooter.jsx`, `ShoppingCartAndCheckout.jsx`, `ContactPage.jsx` and `ProductDetailPage.jsx` — search for `wa.me` |

---

## 6. Using VS Code

### Folders to open regularly
- 📘 **docs/** — guides (start here).
- 🛍️ **client/src/pages/** — to find a page.
- 🛍️ **client/src/components/** — header, footer, cart, product cards.
- 🛍️ **client/src/admin/** — admin screens.
- 🛍️ **client/src/styles/website-design.css** — colours and design.
- ⚙️ **server/src/routes/** — what the server does for each request.

### Never edit these by hand
| Folder / file | Why |
|---|---|
| `node_modules/` (in `client` and `server`) | Downloaded libraries — changes are lost and can break everything. Hidden and read-only in VS Code. |
| `package-lock.json` | Written automatically by npm. Opens read-only. |
| `server/uploads/` | Managed by the dashboard — add/replace images through Admin instead. |
| `logs/` | Written automatically. Read them, don't edit them. |
| `.git/` | Git's internal history. Hidden. |
| `server/.env` | Only edit if you know exactly what you are changing — a mistake stops the server. Never share it. |

### Find a page or feature
- **Quick open a file by name:** press **Ctrl + P**, type part of the name (e.g. `checkout`, `header`, `banner`) and press Enter.
- **Search all code:** press **Ctrl + Shift + F** and type the text you see on the website, for example
  `Cash on delivery` or `Build your daily`. Click a result to open the file at that line.
  (`node_modules`, lock files, logs and uploads are excluded from search.)
- **Search inside the open file:** **Ctrl + F**.
- **Jump to where something comes from:** hold **Ctrl** and click a name in an `import` line
  (for example `ProductCard`) — VS Code opens that file. **F12** does the same.
- **Go back** to where you were: **Alt + ←**.
- **List the parts of a file:** **Ctrl + Shift + O**.

**Tip:** words you see on a page are usually in that page's file. Search for the exact words, then edit them there.

### Avoid accidental changes
- Dependency files open **read-only** (you will see a lock icon / "read-only" in the tab).
- A white dot on a tab means **unsaved changes** — press **Ctrl + Z** to undo, or close the tab and choose *Don't Save*.
- Turn on **File → Auto Save** only when you are comfortable; otherwise save on purpose with **Ctrl + S**.
- Before bigger changes, save a version in Git (**Source Control** icon on the left → type a message → **Commit**),
  or in a terminal: `git add -A` then `git commit -m "before my change"`.
- See what you changed: **Source Control** icon → click a file to see old vs new side by side.
- Undo all changes to one file since the last commit: right-click it in Source Control → **Discard Changes**.

---

## 7. Common tasks

| I want to… | Do this |
|---|---|
| Change a product's name, price or stock | Admin → Products → edit (no code) |
| Change product photos | Admin → Products → edit → Product Images (no code) |
| Give, change or remove a product discount | Admin → Products → **% Discount** button, or **Edit** → **Discount (%)** (0 = no discount). The shop then shows the new price with the old one crossed out (no code) |
| Change homepage banners | Admin → Homepage Banners (no code) |
| Change a sentence on a page | Ctrl + Shift + F → search the sentence → edit it in that file → save |
| Change a colour | `website-design.css` → change the value next to `--wine` (etc.) at the top |
| Change delivery fees | `server/src/routes/orderRoutes.js` (`DELIVERY_FEES`) **and** the text in `ShoppingCartAndCheckout.jsx` |
| See why the site doesn't start | `logs/autostart.log`, then `logs/backend.log` / `logs/frontend.log` |
| Start / stop the website | Double-click `start-skinora.bat`, or see [WINDOWS_AUTOSTART.md](WINDOWS_AUTOSTART.md) |

---

## 8. Files renamed during the reorganization

Old names (left) were changed to clearer names (right). The code inside works exactly as before; all links between
files were updated. Git remembers each file's full history under its new name (`git log --follow <file>`).

| Old name | New name |
|---|---|
| `client/src/components/BagDrawer.jsx` | `client/src/components/ShoppingCartAndCheckout.jsx` |
| `client/src/components/Header.jsx` | `client/src/components/WebsiteHeader.jsx` |
| `client/src/components/Footer.jsx` | `client/src/components/WebsiteFooter.jsx` |
| `client/src/components/QuickViewModal.jsx` | `client/src/components/ProductQuickView.jsx` |
| `client/src/context/StoreContext.jsx` | `client/src/context/ShoppingCartContext.jsx` |
| `client/src/api/client.js` | `client/src/api/backendApi.js` |
| `client/src/pages/ShopPage.jsx` | `client/src/pages/ShopProductListPage.jsx` |
| `client/src/pages/OrdersHelpPage.jsx` | `client/src/pages/OrderTrackingPage.jsx` |
| `client/src/pages/AdminPage.jsx` | `client/src/admin/AdminDashboard.jsx` |
| `client/src/components/admin/BannerManager.jsx` | `client/src/admin/HomepageBannerManagement.jsx` |
| `client/src/components/admin/ProductImageManager.jsx` | `client/src/admin/ProductImageManagement.jsx` |
| `client/src/components/admin/imageUtils.js` | `client/src/admin/imageUploadHelpers.js` |
| `client/src/styles/skinora.css` | `client/src/styles/website-design.css` |
| `server/src/config/db.js` | `server/src/database/databaseConnection.js` |
| `server/src/models/` (6 files) | `server/src/database/models/` (same file names) |
| `server/src/seed/seedData.js` | `server/src/database/sampleData.js` |
| `server/src/config/bannerDefaults.js` | `server/src/config/homepageBannerDefaults.js` |
| `server/src/middleware/auth.js` | `server/src/middleware/adminAuthentication.js` |
| `server/src/middleware/upload.js` | `server/src/middleware/imageUpload.js` |
| `server/src/routes/authRoutes.js` | `server/src/routes/adminLoginRoutes.js` |
| `server/src/routes/adminRoutes.js` | `server/src/routes/adminDashboardRoutes.js` |
| `server/src/routes/bannerRoutes.js` | `server/src/routes/homepageBannerRoutes.js` |
| `server/src/routes/publicRoutes.js` | `server/src/routes/newsletterAndContactRoutes.js`, renamed again on 18 Dec 2026 to `server/src/routes/contactRoutes.js` |

**Not renamed on purpose:** `client/` and `server/` (renaming them would also move `node_modules` and break the
start-up scripts and the Windows task), and standard names that tools expect: `main.jsx`, `App.jsx`, `index.html`,
`vite.config.js`, `server/src/index.js`, `package.json`. Their purpose is explained above.

**Going back:** a Git rollback point named `before-reorganization` was created first. To see it: `git show before-reorganization --stat`.
