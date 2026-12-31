# Skinora — Managing Images

This guide explains how to change the **homepage banners** and **product images**:

- **Part A** — from the Admin Dashboard (recommended, no code)
- **Part B** — manually, through the project folders and code (backup method)
- **Part C** — image sizes, formats and where files are stored

---

## Part A — Using the Admin Dashboard (recommended)

### A1. Change a homepage banner

> **Update:** the homepage now shows **one** hero banner, managed in Admin Dashboard → **Homepage Hero Banner**.
> See [HOMEPAGE_HERO_BANNER_GUIDE.md](HOMEPAGE_HERO_BANNER_GUIDE.md). The steps below describe the older three-banner
> editor, which is kept in the code but hidden from the dashboard.

The older carousel had three
promotional banners you can manage: **Cleanse & Brighten**, **Barrier & Sun Protection** and **Soothe & Restore**.
Each banner shows **two square images side by side**, a small label, a heading, a description, up to two buttons
and up to two highlight lines.

1. Open **http://localhost:5173/admin** and sign in.
2. Click the **Homepage Banners** tab. You will see the three banners, each in its own box.
3. In the box of the banner you want to change:
   - **Change an image:** click **Replace image** under the image, choose a photo from your laptop.
     A preview appears immediately with the label **"New — not saved yet"**. Changed your mind? Click **Keep old**.
     If the photo is small or not square, a yellow note tells you (it will still work).
   - **Caption:** the short text under each image (optional).
   - **Small label above the heading** — e.g. *Morning & Evening Ritual*.
   - **Heading** — e.g. *Cleanse & Brighten*.
   - **Word shown in italics** — one word (or a few words) from the heading that should appear in
     *italics*, e.g. *Brighten*. The **Heading preview** line shows the result. Leave empty for no italics.
   - **Description** — up to 300 characters.
   - **Main button text / link** — e.g. *Shop brightening* → `/shop?concern=Brightening`.
   - **Second button** — optional; leave both text and link empty to hide it.
   - **Highlight lines** — up to two short lines shown with a ✦ sparkle (optional).
   - **Show this banner on the homepage** — untick to hide this banner, tick to show it again.
4. Click **Save changes** (in that banner's box). A green message confirms the save.
5. Open (or refresh) the homepage and click the carousel dots to see your banner.

**Other buttons**
- **Discard changes** — forget everything you changed since the last save.
- **Restore original** — fills the box with the original Skinora text and images. Press **Save changes** to publish it.

**Links you can use for buttons**

| Goes to | Link |
|---|---|
| All products | `/shop` |
| A category | `/shop?category=Serum` (Cleanser, Toner, Serum, Moisturizer, Sunscreen, Eye Care) |
| A skin concern | `/shop?concern=Hydration` (Brightening, Soothing, Barrier+Repair, Acne+%26+Blemishes, …) |
| Best sellers / New arrivals | `/shop?bestSeller=true` · `/shop?newArrival=true` |
| One product | `/product/<product-slug>` — copy it from the product page address |
| Another website | `https://...` (opens in a new tab) |

Links must start with `/` or `https://` — anything else is refused for safety.

### A2. Change product images

1. Open **http://localhost:5173/admin** → **Products** tab.
2. Click the **edit** (pencil) button of the product — or **+ Add Product** for a new one.
3. In **Product Images**:
   - **Add images from your computer** — choose one or several photos. Each shows a preview marked
     **"New — not saved yet"**.
   - The **first image is the main image** (marked *Main image*). It is used on product cards, the shop,
     search results, the bag and as the first picture on the product page.
     The other images appear as thumbnails on the product page.
   - Buttons under each image:
     ☆ **make main image** · ← → **move** · ⟳ **replace** with another photo · ✕ **remove from this product**.
4. Click **Save Product**. New photos are uploaded and the product is updated.
   Clicking **Cancel** (or outside the window) changes nothing.

Only the images change — names, prices, stock and categories stay exactly as they are unless you edit those fields.

### A3. Good to know
- Nothing is published until you press **Save changes** / **Save Product**.
- Old image files are **never deleted automatically**. Replacing or removing an image only stops it being used.
- Accepted: **JPG, PNG, WebP, GIF**, up to **5 MB** per image. Files that are not real images are refused.
- Only a signed-in admin can upload or change images.

---

## Part B — Replacing banner images manually (through the project folders)

Use this only if the dashboard is not available.

### B1. Where images are stored

| Folder | What is inside | Address in the browser |
|---|---|---|
| `client/public/images/` | The built-in images that came with the project (`prod-*.jpg`, `story-textures.jpg`) | `/images/<file>` |
| `server/uploads/banners/` | Banner images uploaded from the dashboard | `/uploads/banners/<file>` |
| `server/uploads/products/` | Product images uploaded from the dashboard | `/uploads/products/<file>` |
| `server/uploads/` (top level) | Images uploaded before this feature existed — still work | `/uploads/<file>` |

The database never stores the image files themselves — only their addresses (paths such as `/uploads/banners/1700000000000-ab12cd-spring.jpg`).
`server/uploads/` is not saved in Git; back it up separately if you move the project.

### B2. Which files control the homepage banners

| File | Controls |
|---|---|
| **MongoDB → `banners` collection** | The three banners **after they have been saved once from the dashboard**. If a banner is saved here, this version is shown. |
| `server/src/config/homepageBannerDefaults.js` | The **original** content of the three banners. Used for any banner never saved from the dashboard, and by **Restore original**. |
| `client/src/pages/HomePage.jsx` → `DEFAULT_BANNERS` | A copy of the original banners, shown only while the page loads or if the server cannot be reached. |
| `client/src/styles/website-design.css` → `.hero-pair-card img`, `.hero-single-img` | The banner image shapes (square 1:1 for banners). Do not change unless you want a new design. |

### B3. How to replace an image without breaking the website

**Method 1 — replace a built-in image file (simplest)**
1. Make a backup copy of the old file (for example `prod-serum-vitc.jpg` → `prod-serum-vitc-old.jpg` in another folder).
2. Prepare the new image with the **same shape** (see Part C) and save it with **exactly the same file name and
   extension** (e.g. `prod-serum-vitc.jpg` — a `.jpg` must stay `.jpg`).
3. Copy it into `client/public/images/`, replacing the old file.
4. In the browser press **Ctrl + F5** to reload without the cache.

⚠️ A built-in image can be used in several places. For example `prod-serum-vitc.jpg` is used by two banners and by
sample products — replacing the file changes it everywhere. To change only one place, use Method 2 or the dashboard.

**Method 2 — add a new image and point a banner to it**
1. Copy the new image into `client/public/images/` with a simple name: lowercase letters, numbers and dashes only,
   e.g. `spring-glow-2027.jpg` (no spaces).
2. Open `server/src/config/homepageBannerDefaults.js` and change the `url` of the image, e.g.
   `{ url: '/images/spring-glow-2027.jpg', caption: 'Step 1 · Low pH Gel Cleanser' }`.
   Keep the quotes, commas and brackets exactly as they are.
3. Make the same change in `client/src/pages/HomePage.jsx` inside `DEFAULT_BANNERS` (keeps the fallback in sync).
4. The backend restarts by itself. If that banner was **never saved** in the dashboard, the homepage now shows the
   new image. If it **was** saved in the dashboard, the saved version wins — open the dashboard, click
   **Restore original** on that banner and **Save changes** (it now uses your new default).
5. Check the homepage (Ctrl + F5).

**Safety checklist**
- Save your work in Git first: `git add -A` then `git commit -m "Before changing images"`. To undo a code change: `git checkout -- <file>`.
- Only change the text between quotes `'...'`. A missing quote or comma stops the page from loading — the
  frontend terminal (or `logs\frontend.log`) shows the file and line.
- Paths start with `/images/` for `client/public/images/` — never write `client/public` in the path.
- Never edit files inside `node_modules/`.

---

## Part C — Recommended image sizes

| Image | Shape | Recommended size | Minimum |
|---|---|---|---|
| Homepage banner images (two per banner) | **Square 1:1** | **1200 × 1200 px** | 800 × 800 px |
| Product images | **Square 1:1** | **1200 × 1200 px** | 800 × 800 px |

- Images are cropped to fit their shape, so keep the important part (the product) in the **centre**, with a little
  space around it.
- Formats: **JPG** for photos (smallest), **PNG** for graphics with sharp edges, **WebP** for best quality/size.
- Maximum upload size is **5 MB**, but aim for **under 500 KB** so the site loads fast. Free tool to shrink images:
  <https://squoosh.app> (choose MozJPEG or WebP, quality around 75–80).
- Use the same background style for all product photos (for example plain beige) so the shop looks consistent.
