# Online Payment (SSLCOMMERZ) — guide

Customers can pay **online** at checkout (bKash, Nagad, Rocket, card or internet banking) through
**SSLCOMMERZ**, or choose **Cash on Delivery** as before.

Skinora uses the SSLCOMMERZ **Sandbox** (test mode) by default. In sandbox mode **no real money is ever charged** —
you pay with SSLCOMMERZ's test accounts. It works on your own computer (`localhost`); no hosting, IPN or ngrok is needed.

> **Status on 16 December 2026: online payment runs as a LOCAL SIMULATION (section G). It is not connected to SSLCOMMERZ.**
> SSLCOMMERZ's own sandbox was not answering:
> `sandbox.sslcommerz.com` (test payments) and `developer.sslcommerz.com` (sandbox registration) timed out from this
> computer and from all 40 places tried by check-host.net. So no sandbox account could be made and **no payment has been
> tested on the real SSLCOMMERZ sandbox yet**.
> Run `npm run check-payment` (section F) to see whether the sandbox is back.

---

## A. Connect the real SSLCOMMERZ sandbox (when it answers again)

0. In the project folder run `npm run check-payment`. Continue only when it says the sandbox server **answers**.
   If the Store ID is set while the sandbox is down, customers see *Pay online* but every attempt fails.
1. Create a free **sandbox** account at **https://developer.sslcommerz.com/registration/**.
   SSLCOMMERZ emails you a **Store ID** and a **Store Password** for the sandbox. A second email is for their report
   panel: that password is **not** the Store Password.
2. Open `server/.env` and add these lines with **your own** values (never share them or commit the file):

   ```
   SSLCOMMERZ_STORE_ID=your-sandbox-store-id
   SSLCOMMERZ_STORE_PASSWORD=your-sandbox-store-password
   SSLCOMMERZ_IS_LIVE=false
   SERVER_PUBLIC_URL=http://localhost:5000
   ```

3. Run `npm run check-payment` again. It should end with **"SSLCOMMERZ sandbox is ready."**
   If the local simulation is on, run `npm run payment-simulator:off` first.
4. Restart the backend (or restart Windows / run `start-skinora.bat`). The backend reads `.env` only when it starts.
5. Open the shop, add something to the bag and go to checkout: a **Payment method** choice now appears.

If the Store ID or password is missing, online payment switches itself **off**: the checkout simply shows Cash on
Delivery like before, and nothing breaks.

| Setting | Meaning |
|---|---|
| `SSLCOMMERZ_STORE_ID` | Store ID from SSLCOMMERZ |
| `SSLCOMMERZ_STORE_PASSWORD` | Store password (API password) from SSLCOMMERZ |
| `SSLCOMMERZ_IS_LIVE` | `false` = sandbox / test mode (default). Only `true` uses the real gateway and real money. |
| `SERVER_PUBLIC_URL` | The backend's address, used for the "return" links. `http://localhost:5000` on your computer. |

> ⚠️ Do **not** set `SSLCOMMERZ_IS_LIVE=true` until you have a real (live) SSLCOMMERZ merchant account, a hosted
> website with HTTPS, and you have tested everything. Live mode takes real money.

---

## B. What the customer sees

1. Checkout → **Payment method**: *Cash on Delivery* (default) or *Pay online*. In test mode a yellow
   "Test mode — no real money is charged" label is shown.
2. **Pay ৳… securely** → the order is created, the items are reserved, and the customer goes to the SSLCOMMERZ page.
3. After paying, SSLCOMMERZ sends the customer back to **`/payment/result`**:
   - **Payment successful** → order number, amount, method (e.g. BKASH). The bag is emptied.
   - **Payment failed / cancelled** → "No money was taken". The order is cancelled, the items go back in stock and
     **the bag is kept**, so the customer can press **Try again** or choose Cash on Delivery.
   - **We're confirming your payment** → SSLCOMMERZ has not confirmed yet (for example the internet dropped).
     The customer can press **Check again**. The shop can check it from the Admin Dashboard (see C).
4. **My Account → My Orders** shows the payment for every order: *Paid online*, *Awaiting payment*, *Payment failed*,
   *Payment cancelled* or *Pay on delivery*.

---

## C. What the admin sees (Admin Dashboard → Orders)

The **Payment** column shows for every order:
- how it is paid: **Online (SSLCOMMERZ)** or **Cash on Delivery**;
- the payment status badge, a **Test** label for sandbox payments;
- for online payments: method (e.g. BKASH), bank reference and SSLCOMMERZ transaction ID, and the reason when a payment
  failed.

**Check payment** (only for *Awaiting payment* orders): asks SSLCOMMERZ directly whether the customer paid. Use it when a
customer says "I paid but the site still says waiting" (for example they closed the browser on the SSLCOMMERZ page).
If SSLCOMMERZ confirms a valid payment the order becomes **Paid**; otherwise nothing changes.

Other rules:
- The **Status** drop-down (Pending → Confirmed → Packed → Shipped → Delivered) is the **delivery** status. It is
  separate from the payment status.
- Cancelling an order that is still *Awaiting payment* also closes the payment (*Payment cancelled*) and puts the items
  back in stock.
- Cancelling an order that is already **Paid** asks for confirmation first: the website does **not** refund money.
  Refund it from the SSLCOMMERZ merchant panel.
- If a payment arrives after the order was cancelled, the order is marked Paid with a red note
  "Paid after the order was cancelled — reopen the order or refund the customer".
- If SSLCOMMERZ marks a payment as **risky**, the order is Paid with a red note. Contact the customer before shipping.
- **Total Revenue** (Overview) counts Cash on Delivery orders that are not cancelled, and online orders only after they
  are **Paid**.

---

## D. How it works (for the curious)

```
Checkout ──POST /api/orders (paymentMethod: "online")──► backend
   backend: checks prices + stock, reserves stock, saves order (paymentStatus "Pending")
   backend ──asks SSLCOMMERZ for a payment page──► SSLCOMMERZ  ──► returns the page address
Browser ──► SSLCOMMERZ payment page (customer pays with test account)
SSLCOMMERZ ──sends the BROWSER back──► POST /api/payments/sslcommerz/success | fail | cancel
   backend ──asks SSLCOMMERZ's Validation API: "is this payment real?"──► SSLCOMMERZ
   checks: status VALID, same transaction ID, same amount, currency BDT  → order "Paid"
Browser ──► /payment/result  (reads the order from the server and shows the result)
```

- **Why no IPN / ngrok?** IPN means SSLCOMMERZ's *server* calls our server. It cannot reach `localhost`. The return
  links go through the customer's **browser**, which is on your computer, so they work. The backend never trusts
  the return by itself — it always confirms with SSLCOMMERZ's Validation API. The admin **Check payment** button covers
  the rare case where the customer never comes back.
- A failed or cancelled return is also double-checked with SSLCOMMERZ before the order is cancelled. If SSLCOMMERZ
  refuses to answer that check, the order stays *Awaiting payment* instead of being cancelled.
- **How Skinora logs in to SSLCOMMERZ:** with the **Store ID + Store Password**, sent by the backend in each request.
  SSLCOMMERZ's own code libraries for this API do the same; they use no access token or refresh token.
- No card numbers, PINs or passwords ever reach Skinora — only SSLCOMMERZ's reference numbers are saved.

Code: `server/src/services/sslcommerzService.js` (talks to SSLCOMMERZ), `server/src/routes/paymentRoutes.js`
(return links + admin check), `server/src/routes/orderRoutes.js` (starts the payment),
`client/src/pages/PaymentResultPage.jsx`, `client/src/utils/paymentHelpers.jsx`.

---

## E. Troubleshooting

| Problem | What to do |
|---|---|
| `check-payment` says the sandbox server does not answer | The problem is at SSLCOMMERZ or your internet, not in Skinora. Try later, or write to SSLCOMMERZ (section F). |
| `check-payment` says "Store Credential Error" | Wrong Store ID / Store Password (do not use the report panel password), or the store is not active |
| No "Payment method" choice at checkout | `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` missing in `server/.env`, or the backend was not restarted |
| "The online payment could not be started" | Wrong Store ID / password, or no internet. The order is cancelled and the stock returned automatically. Check the backend window for `[Payment]` messages. |
| Customer paid but order says *Awaiting payment* | Admin → Orders → **Check payment** |
| After paying, the browser shows "can't reach this page" | The backend is not running on `SERVER_PUBLIC_URL`, or the frontend is not on the first address in `CLIENT_ORIGIN` |

---

## F. Check the sandbox, and who to contact

```
npm run check-payment
```

It checks, in order: does the sandbox server answer, are the Store ID and password set, does SSLCOMMERZ accept them, and
do its two checking APIs answer. It creates no order, does not use the database, never prints the Store ID or password,
and refuses to run in live mode.

**Getting sandbox credentials**
- The official way is the registration page in section A. No other official sign-up for sandbox credentials was found.
- `https://join.sslcommerz.com` is for **real merchants** (business papers, bank details, face check). It is not the sandbox.
- SSLCOMMERZ's public code examples contain a sample store called `testbox`. It is **not** set up in Skinora: SSLCOMMERZ
  does not say it is meant for other people's websites, and it could not be tested while the sandbox was down.

**Contacts published by SSLCOMMERZ**
- Technical / sandbox questions: `integration@sslcommerz.com`
- General support: `support@sslcommerz.com`, +880 1988 110000

---

## G. Local payment simulation (for the university demonstration)

**This is a local SSLCOMMERZ-style simulation. It is not SSLCOMMERZ, and no money moves.** It exists because the official
sandbox is not available. Say this clearly when you present the project.

```
npm run payment-simulator:on      (already on)
npm run payment-simulator:off     (back to the official SSLCOMMERZ settings)
```

**What is simulated and what is real project code**

| Part | |
|---|---|
| Checkout, orders, stock, result pages, Admin Dashboard | Skinora's normal code |
| Starting a payment, return links, payment checks | Skinora's normal SSLCOMMERZ code, with the same addresses and field names |
| The gateway that answers (payment page, Validation API) | **Simulated**: `paymentSimulatorRoutes.js` |

**Demonstration**

1. Log in as a customer, put a product in the bag → Checkout → **Pay online** → **Pay securely**.
2. Choose any payment method (bKash, Nagad, Rocket, card or internet banking), press **Continue**, and enter the code **123456**:

| Choice | Result |
|---|---|
| The right code (**123456**) | Payment successful. The order is Paid in the Admin Dashboard, the stock stays reduced, the bag is emptied |
| **Cancel payment** | Payment cancelled. The order is cancelled and the stock returns |
| A wrong code 3 times | Payment failed. The order is cancelled, the stock returns, the bag is kept |

3. **Duplicate callback:** copy the address of the payment page before you pay. Open it again after paying: it sends the
   same answer again, and the order and stock do not change.

Simulated orders are real orders in your database: they reduce stock and count in *Total Revenue*. They are marked
**Simulation** in the Admin Dashboard. Cancel a demonstration order to return its stock.

**Safety**
- It has its own random Store ID and password in `server/.env` (`SSLCOMMERZ_SIMULATOR_*`). They are **not** SSLCOMMERZ credentials.
- It never runs in live mode, in production mode, on a public address, or for other computers.
- A simulated payment can never confirm an order that was started with the real sandbox or live gateway.
- It never asks for real card numbers, PINs or account numbers.

**What about Access Tokens and Refresh Tokens?** SSLCOMMERZ's checkout API does not use them. Its equivalent is:

| Often heard | SSLCOMMERZ checkout |
|---|---|
| API key + secret | **Store ID + Store Password**, sent by the backend in every request |
| Access token | A **session key** for each payment, inside the payment page address |
| Refresh token | None: every payment starts a new session |
| Proof of payment | A **val_id**, which the backend checks with the Validation API |

Grant and refresh tokens belong to other gateways, such as bKash's own API. The simulation therefore does not invent them.
