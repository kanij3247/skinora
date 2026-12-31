# Skinora — Customer Accounts Guide

How customer registration, login, checkout protection, the saved bag and **My Account** work.
Added on **9 December 2026**. Secret values (passwords, JWT secret, database address) are never shown here; they live only in `server/.env`.

---

## 1. What changed for shoppers

| Before | Now |
|---|---|
| Anyone could place an order without an account | Anyone can still **browse everything** and **fill the bag**. To **place an order** the shopper must log in or create a free account |
| Orders could only be found with order number + phone | Customers see **all their orders** under **My Account → My Orders**, with delivery progress. Public tracking at `/orders` still works |
| The bag lived only in one browser | When logged in, the bag is **saved to the account** and comes back on the next login, on any device |

Pages added:

| Address | Page |
|---|---|
| `/login` | Log in with **email or mobile number** + password (Show/Hide password, link to Register, "Continue shopping") |
| `/register` | Create account: full name, email, mobile, password, confirm password |
| `/account` | My Profile — change name / mobile, change password |
| `/account/orders` | My Orders — list with status |
| `/account/orders/<order number>` | Order details — items, totals, delivery address, progress (Pending → Confirmed → Packed → Shipped → Delivered) |

The header has a new **person icon**: it opens Log in (visitor) or My Account (logged in — a small gold dot shows you are signed in). The mobile menu shows *Log in / Create account* or *My Account / My Orders*.

The **admin login is unchanged** and completely separate.

---

## 2. How it works, step by step

### 2.1 Registration
1. `CustomerRegisterPage.jsx` checks the form in the browser first (`utils/customerAccountHelpers.js`) so mistakes show immediately.
2. It sends `POST /api/customer/register` (`customerAccountRoutes.js`). The server checks **everything again** (`server/src/config/customerValidation.js`):
   - email must look like an email (stored in lower case);
   - mobile must be a Bangladesh mobile: `01712345678`, `+8801712345678`, `8801712345678` or with spaces/dashes are all accepted and stored as `01712345678`;
   - password 8–72 characters with at least one letter and one number; confirm password must match;
   - email and mobile must not already belong to another account (→ "An account with this email/mobile number already exists. Please log in instead." with a **Log in** link).
3. The password is turned into a **bcrypt hash** (10 rounds). The real password is never stored.
4. A new `users` record is created with `role: "customer"`. The server answers with a **customer token**, so the customer is **logged in straight away**.

### 2.2 Login
1. `CustomerLoginPage.jsx` sends `POST /api/customer/login` with `identifier` (email **or** mobile) and `password`.
2. The server looks for a **customer** with that email or mobile and compares the password with the hash. Wrong password and unknown account give the **same** message ("Incorrect email/mobile number or password.") so nobody can find out which emails are registered.
3. Admin accounts cannot log in here, and customer accounts cannot log in to `/admin`.

### 2.3 The login token
- The token is a JSON Web Token valid for **7 days**, saved in the browser under `skinora_customer_token` (the admin token uses a different key, `skinora_admin_token`).
- It is marked for the audience `skinora-customer` and the role `customer`. The server's `requireCustomer` check (`server/src/middleware/customerAuthentication.js`) accepts only such tokens; `requireAdmin` refuses them. So a customer can never call admin APIs, and an admin token cannot be used as a customer.
- If the token expires or is invalid, the server answers 401 and the website quietly logs the customer out.

### 2.4 Checkout protection (the important part)
1. A visitor presses **Checkout** in the bag. `ShoppingCartAndCheckout.jsx` (`startCheckout` → `goToLogin`) closes the bag and opens `/login?next=checkout&from=<the page they were on>`. A notice says *"Your bag is kept safe."* The bag is **not** cleared.
2. The visitor logs in, or clicks **Create an account** (the same `next`/`from` travel along).
3. After success, `hooks/useFinishCustomerLogin.js`:
   - merges the guest bag into the account (see 2.5);
   - returns to the page they came from;
   - opens the bag directly on the **checkout form**, with name and mobile already filled in from the account.
4. **The server enforces it too:** `POST /api/orders` has `requireCustomer` in front of it (`server/src/routes/orderRoutes.js`). Without a valid customer token the answer is **401 "Please log in to continue."** — so the rule cannot be bypassed by calling the API directly.
5. The new order is saved with `customer: <the customer's id>`, and the customer's saved bag is emptied.

Everything else about ordering is unchanged: Cash on Delivery (or online payment, see [ONLINE_PAYMENT_GUIDE.md](ONLINE_PAYMENT_GUIDE.md)), prices and stock re-checked on the server, stock reduced when ordering and returned when the admin or the customer cancels.

### 2.5 The bag (guest bag + saved bag)
- **Visitor:** the bag is kept in the browser (`localStorage`, key `skinora_bag_v1`), exactly as before.
- **At login / registration:** the browser sends its bag to `POST /api/customer/cart/merge`. The server (`server/src/services/customerCartService.js`, `normalizeCart`) adds it to the bag already saved in the account and:
  - combines the same product + size into **one line**, adding the quantities;
  - limits each quantity to the **stock available now** (the customer sees "Some bag items were updated to match available stock.");
  - drops hidden, deleted, out-of-stock or invalid items;
  - takes names, pictures and **prices from the database** — a price sent by the browser is never used.
- **While logged in:** every change to the bag is saved to the account (`PUT /api/customer/cart`) half a second after the change.
- **Log out / token expired:** the bag is cleared from this browser (it stays saved in the account and comes back at the next login). This protects the customer on a shared computer.
- **After an order:** the saved bag is emptied.

### 2.6 My Account
- `CustomerAccountPage.jsx` asks `GET /api/customer/me`, `GET /api/customer/orders` and `GET /api/customer/orders/<number>`.
- The server always filters by the logged-in customer's id, so a customer **only ever sees their own** profile and orders. Opening someone else's order number gives "This order was not found in your account."
- **Cancel order:** the order details page has a **Cancel order** button (it asks once more first) while the order is *Pending* or *Confirmed*. The stock goes back and the admin sees **"Cancelled by customer"** under the status. From *Packed* on, or when the order was paid online (a refund is needed), the customer has to contact the shop. Rule: `CUSTOMER_CAN_CANCEL` in `server/src/services/orderStockService.js`; route: `POST /orders/:orderNumber/cancel` in `customerAccountRoutes.js`.
- Logged-out visitors who open `/account...` are sent to `/login` and brought back afterwards.

### 2.7 Admin Dashboard
**Admin → Orders** now shows, under the customer's name, a line **"Account: name · email · mobile"** for orders placed by a customer account. Orders placed before customer accounts existed show **"Guest order (before customer accounts)"** and work exactly as before.

---

## 3. Where the data is stored (MongoDB)

| Collection | What was added |
|---|---|
| `users` | Customers are stored here too, with `role: "customer"`, plus `phone` and `cart` (saved bag). Admins keep `role: "admin"`. Existing admin records were **not** changed |
| `orders` | New field `customer` (the id of the customer account). Old orders simply do not have it |

Two new **indexes** were created automatically when the server restarted (no data was changed):
- `users.phone_1` — unique mobile numbers (only for records that have a mobile, so admins are not affected);
- `orders.customer_1` — fast "my orders" lookups.

The database connection itself did not change: `server/src/database/databaseConnection.js` uses `MONGODB_URI` from `server/.env`.

---

## 4. Security summary
- Passwords hashed with bcrypt; `passwordHash` is removed from every API answer (`User.js` `toJSON`).
- Customer and admin tokens are not interchangeable (different audience + role checks).
- The order API requires a customer login on the server.
- Customers can only read their own profile, saved bag and orders.
- Rate limits per IP address: **login** — 10 failed attempts per 15 minutes; **registration** — 10 per hour; **password change** — 10 failed attempts per 15 minutes. Over the limit the customer sees "Too many … Please wait a few minutes and try again."
- All input is validated on the server (the browser checks are only for convenience).

---

## 5. Files

### Created
| File | Purpose |
|---|---|
| `server/src/routes/customerAccountRoutes.js` | All `/api/customer/...` endpoints: register, login, profile, password, saved bag, my orders; rate limits |
| `server/src/middleware/customerAuthentication.js` | Makes customer tokens (`signCustomerToken`) and checks them (`requireCustomer`) |
| `server/src/config/customerValidation.js` | Email, Bangladesh mobile, password and name rules |
| `server/src/services/customerCartService.js` | Checks and merges saved bags against the database |
| `client/src/context/CustomerAuthContext.jsx` | Remembers who is logged in; log in / register / log out for the whole site |
| `client/src/hooks/useFinishCustomerLogin.js` | After login/register: merge bag, go back, reopen checkout |
| `client/src/pages/CustomerLoginPage.jsx` | `/login` |
| `client/src/pages/CustomerRegisterPage.jsx` | `/register` |
| `client/src/pages/CustomerAccountPage.jsx` | `/account`, `/account/orders`, `/account/orders/:orderNumber` |
| `client/src/components/CustomerAuthParts.jsx` | Shared login/register layout, password box with Show/Hide, messages |
| `client/src/utils/customerAccountHelpers.js` | Browser-side form checks, order progress steps, date format |
| `docs/CUSTOMER_ACCOUNTS_GUIDE.md` | This guide |

### Changed
| File | Change |
|---|---|
| `server/src/database/models/User.js` | Roles `admin` / `customer`, `phone`, saved `cart`; hash never sent out |
| `server/src/database/models/Order.js` | New `customer` field (link to the account) |
| `server/src/routes/orderRoutes.js` | Placing an order requires a customer login; order linked to the customer; saved bag emptied |
| `server/src/routes/adminLoginRoutes.js` | Admin login accepts **only** admin accounts (customers can never get into `/admin`) |
| `server/src/routes/adminDashboardRoutes.js` | Orders list includes the customer account's name, email, mobile |
| `server/src/index.js` | Mounts `/api/customer` |
| `client/src/api/backendApi.js` | Customer API functions; sends the customer token when ordering |
| `client/src/context/ShoppingCartContext.jsx` | Merges and saves the bag for logged-in customers |
| `client/src/components/ShoppingCartAndCheckout.jsx` | Checkout asks visitors to log in; name/mobile pre-filled; "View my order" after ordering |
| `client/src/components/WebsiteHeader.jsx` | Account icon; account links in the mobile menu |
| `client/src/pages/OrderTrackingPage.jsx` | Small heading "Order Help" and a link to My Account |
| `client/src/admin/AdminDashboard.jsx` | Shows the customer account line on each order |
| `client/src/App.jsx` | New page addresses; login memory wraps the site |
| `client/src/styles/website-design.css` | Styles for login, register and My Account (desktop + mobile) |

---

## 6. How to test it yourself

Use a made-up email such as `test1@example.com` and any mobile like `01712345678`.

1. Open `http://localhost:5173`, browse the shop **without logging in** — everything works.
2. Add a product to the bag and press **Checkout** → you are taken to **Log in**, with the message that your bag is kept safe.
3. Click **Create an account**. Try mistakes first: a wrong email, `12345` as mobile, a short password, two different passwords → each shows a clear message.
4. Fill it in correctly and press **Create account** → you are logged in, returned to the page you were on, and the checkout opens with your name and mobile filled in. The bag still has your product.
5. Enter an address and **Place order** → order confirmation → **View my order** shows it in My Account.
6. Open **Admin → Orders**: the new order shows "Account: name · email · mobile".
7. Click **Log out** in My Account. Try `/account` → you are sent to Log in.
8. Log in with the **mobile number** instead of the email → works. Try a wrong password → "Incorrect email/mobile number or password."
9. Try registering again with the same email or mobile → "already exists. Please log in instead."
10. Log out, add a product as a visitor, then log in → the guest bag is kept and merged with anything saved in the account.

To remove test accounts later, ask for help — there is no "delete customer" button in the dashboard yet.

---

## 7. Troubleshooting

| Problem | Reason / fix |
|---|---|
| "Too many login attempts. Please wait a few minutes" | 10 wrong passwords in 15 minutes from the same network. Wait 15 minutes (restarting the backend also clears it) |
| "Please log in to continue." while ordering | The login expired (7 days) or the customer logged out in another tab. Log in again — the bag is saved in the account |
| A customer forgot their password | There is no "forgot password" yet (the site sends no emails/SMS). The customer can create a new account with another email, or the shop can ask a developer for help |
| The admin can't log in with a customer's details | Correct — admin login only accepts admin accounts |
| An old order shows "Guest order" | It was placed before customer accounts existed; nothing is wrong |

---

## 8. Not included (possible future work)
- "Forgot password" by email or SMS.
- A customer list in the Admin Dashboard (view / block / delete customers).
- Linking old guest orders to an account (e.g. by matching mobile numbers).
- Online payments — added later with SSLCOMMERZ (sandbox by default); see [ONLINE_PAYMENT_GUIDE.md](ONLINE_PAYMENT_GUIDE.md).
