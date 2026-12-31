# Homepage Hero Banner — guide

The homepage (`/`) shows **one** large hero banner. Everything in it is managed from the Admin Dashboard:
the image(s), the text, the button and the design. Nothing about the banner is written into the website code.

You can use the banner for product announcements, promotions and offers, seasonal campaigns, new arrivals,
store announcements or a brand message. There is always exactly **one** banner. It is not a slider or carousel.

---

## A. Change the banner (Admin Dashboard)

1. Open the Admin Dashboard (`/admin`) and sign in.
2. Click the **Homepage Hero Banner** tab.
3. At the top you see **On the website now**: whether the banner is shown or hidden, and when it was last saved.
4. Below that is the **Preview**. Every change you make shows there straight away.
   - **Desktop / Mobile** switch between a computer-sized and a phone-sized preview.
   - **Full-size preview** shows the banner across the whole screen (press **Esc** or **Close preview** to go back).
   - The website does **not** change until you press **Save changes**.
5. Make your changes (see the sections below).
6. Press **Save changes**. New images are uploaded at this moment, and the banner is published.
7. Open (or refresh) the homepage to see it.

Other buttons:
- **Discard changes** — forget everything you changed since the last save.
- **Restore original** — fill the form with the original Skinora banner ("Because Real Matters."). It is only
  published if you then press **Save changes**.

If you switch to another dashboard tab and come back, your unsaved changes are still there. If you try to close or
reload the page with unsaved changes, the browser asks you first.

### Images
| Field | What it does |
|---|---|
| **Desktop & tablet image** | The main banner image. A wide picture of about **2400 × 1050 px** works best. |
| **Mobile image (optional)** | A separate tall picture for phones, about **1080 × 1350 px**. If empty, phones use the desktop image. |
| **Image description** | Optional. Read out by screen readers for blind visitors. |

- **Choose image / Replace image**: pick a file from your computer. It appears in the preview right away with the
  label "New — not saved yet".
- **Keep old / Cancel**: undo the picked file.
- **Remove**: no image. The banner then shows the background colour.
- Allowed: JPG, PNG, WebP or GIF, at most **5 MB**. Anything else is refused, both in the dashboard and on the server.
- The image always **fills** the banner and is **cropped, never stretched**, so it is never distorted. Keep the
  important part of a photo near the middle.
- Uploaded files are stored in `server/uploads/banners/`. Replaced or removed images are **not** deleted from disk.

### Text — every field can be left empty
| Field | Example |
|---|---|
| Small label above the heading | `New Arrival`, `Winter Offer` |
| Main heading | `Glow All Season Long` |
| Word shown in italics (optional) | `Season`. It must appear exactly like this in the heading. |
| Supporting description | One or two short sentences |
| Button text + Button link | `Shop the Offer` → `/shop?category=Moisturizer` |

To show a button, fill in **both** button fields. Leave both empty for no button. A link is either a page on this
site starting with `/` (for example `/shop`, `/product/<name>`) or a full address starting with
`https://`. Outside links open in a new tab.

### Design
| Setting | Options |
|---|---|
| Text alignment | Left · Center · Right. How the lines of text line up. |
| Text position | Left · Center · Right. Where the text block sits in the banner. |
| Banner height | Compact · Standard · Tall · Full screen |
| Button style | Wine · Outline (uses the text colour) · Gold · Light |
| Text colour | Any colour. Quick picks: Wine, Espresso, White, Cream, Gold. |
| Background colour (optional) | Shown when there is no image (and while the image loads). **None** = the page colour. |
| Overlay colour + Overlay strength | A soft layer over the image so the text stays readable. Use 0–80%; 0% means no overlay. |

Tips:
- Light photo → dark text (Wine or Espresso), with the overlay at 0–15%, or a light overlay.
- Dark or busy photo → White text with a dark overlay at 30–50%.

### Show or hide the banner
Tick or untick **Show this banner on the homepage**, then press **Save changes**.
When the banner is hidden, the homepage shows **no** banner at all: no empty box and no blank banner area. The
banner's settings stay saved, so switching it on again brings back exactly the same banner.

---

## B. How it works (for developers)

| File | Role |
|---|---|
| `server/src/database/models/HeroBanner.js` | MongoDB model. Collection `herobanners`, **one** record with key `main` (unique), so there can never be a second banner. |
| `server/src/config/heroBannerDefaults.js` | The original banner, used until the first save and by **Restore original**. It also lists the allowed options and text limits. |
| `server/src/routes/heroBannerRoutes.js` | Public `GET /api/hero-banner`, and admin `GET`/`PUT /api/admin/hero-banner` with full validation. |
| `server/src/routes/adminDashboardRoutes.js` | Mounts the admin router behind `requireAdmin` (admin login required). |
| `server/src/index.js` | Mounts the public router at `/api/hero-banner`. |
| `client/src/components/HomepageHeroBanner.jsx` | Draws the banner. It is used by both the homepage and the admin preview, so the preview always matches the real site. |
| `client/src/pages/HomePage.jsx` | Loads the banner from the API and shows it, or shows nothing when it is hidden. |
| `client/src/admin/HeroBannerManagement.jsx` | The **Homepage Hero Banner** tab: form, live preview, save. |
| `client/src/styles/website-design.css` | Styles in the sections "Homepage ( / ) — the ONE hero banner" and "Admin → Homepage Hero Banner editor". |

- **Security:** only a signed-in admin can read the editable settings, save the banner or upload images.
  Requests without a login get `401`; customer logins get `403`.
- **Validation (server):**
  - Images must be image paths on this site (`/uploads/…` or `/images/…`, JPG/PNG/WebP/GIF); outside image
    addresses and `..` paths are refused.
  - Links must start with `/` or `https://` (no `javascript:` and no `//`).
  - Colours must be `#rrggbb`.
  - Overlay must be a whole number from 0 to 80.
  - Alignment, position, height and button style must be one of the listed options.
  - Text lengths are limited.
  - Unknown fields are ignored.
- **Hidden banner:** `GET /api/hero-banner` returns `{ "banner": null }`, so hidden content is never sent to visitors.
- **Responsive:** the banner uses CSS *container queries*.
  - Its layout follows the banner's own width, which is why the 375px admin preview looks exactly like a phone.
  - On the real site, phones up to 640px wide get the mobile image through `<picture>`.
- The older three-banner system (`Banner` model, `/api/banners`, the hidden "Homepage Banners" tab) is untouched
  and separate. The homepage does not use it.

API details: see [API.md](API.md), section "Homepage hero banner".
