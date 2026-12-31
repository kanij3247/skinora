import express from 'express';
import Banner from '../database/models/Banner.js';
import { BANNER_DEFAULTS, BANNER_KEYS } from '../config/homepageBannerDefaults.js';
import { SAFE_LINK, SAFE_IMAGE_PATH } from '../config/validationRules.js';

const PUBLIC_FIELDS = [
  'key', 'position', 'eyebrow', 'heading', 'headingHighlight', 'description',
  'primaryButton', 'secondaryButton', 'images', 'specs', 'isActive'
];

function pick(obj, fields) {
  return Object.fromEntries(fields.map((f) => [f, obj[f]]));
}

/** All three banners: saved version if it exists, otherwise the original default. Sorted by position. */
async function getAllBanners() {
  const saved = await Banner.find({ key: { $in: BANNER_KEYS } }).lean();
  return BANNER_KEYS.map((key) => {
    const doc = saved.find((b) => b.key === key);
    const base = BANNER_DEFAULTS[key];
    return doc
      ? { ...pick(base, ['name']), ...pick(doc, PUBLIC_FIELDS), isCustomized: true, updatedAt: doc.updatedAt }
      : { ...base, isCustomized: false, updatedAt: null };
  }).sort((a, b) => a.position - b.position);
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Checks and cleans the data sent from the dashboard. Returns { errors, value }. */
function validateBanner(body, key) {
  const errors = [];
  const value = {
    key,
    position: BANNER_DEFAULTS[key].position,
    eyebrow: str(body.eyebrow),
    heading: str(body.heading),
    headingHighlight: str(body.headingHighlight),
    description: str(body.description),
    primaryButton: { label: str(body.primaryButton?.label), link: str(body.primaryButton?.link) },
    secondaryButton: { label: str(body.secondaryButton?.label), link: str(body.secondaryButton?.link) },
    images: Array.isArray(body.images)
      ? body.images.map((img) => ({ url: str(img?.url), caption: str(img?.caption) }))
      : [],
    specs: Array.isArray(body.specs) ? body.specs.map(str).filter(Boolean) : [],
    isActive: body.isActive !== false
  };

  if (!value.heading) errors.push('Heading is required.');
  if (value.heading.length > 80) errors.push('Heading must be 80 characters or fewer.');
  if (value.headingHighlight.length > 40) errors.push('Highlighted word must be 40 characters or fewer.');
  if (value.headingHighlight && !value.heading.includes(value.headingHighlight)) {
    errors.push('The highlighted word must appear exactly as written in the heading (or leave it empty).');
  }
  if (value.eyebrow.length > 60) errors.push('Small label must be 60 characters or fewer.');
  if (value.description.length > 300) errors.push('Description must be 300 characters or fewer.');

  const checkButton = (btn, name, required) => {
    if (!btn.label && !btn.link) {
      if (required) errors.push(`${name}: button text and link are required.`);
      return;
    }
    if (!btn.label) errors.push(`${name}: button text is required when a link is set.`);
    if (btn.label.length > 40) errors.push(`${name}: button text must be 40 characters or fewer.`);
    if (!btn.link) errors.push(`${name}: link is required when button text is set.`);
    else if (!SAFE_LINK.test(btn.link) || btn.link.length > 300) {
      errors.push(`${name}: link must start with / (a page on this site, e.g. /shop) or with https://`);
    }
  };
  checkButton(value.primaryButton, 'Main button', true);
  checkButton(value.secondaryButton, 'Second button', false);

  if (value.images.length !== 2) errors.push('A banner needs exactly 2 images.');
  value.images.forEach((img, i) => {
    if (!SAFE_IMAGE_PATH.test(img.url) || img.url.includes('..')) {
      errors.push(`Image ${i + 1}: please upload an image (JPG, PNG, WebP or GIF).`);
    }
    if (img.caption.length > 80) errors.push(`Image ${i + 1}: caption must be 80 characters or fewer.`);
  });

  if (value.specs.length > 2) errors.push('At most 2 highlight lines are allowed.');
  value.specs.forEach((s, i) => {
    if (s.length > 60) errors.push(`Highlight line ${i + 1} must be 60 characters or fewer.`);
  });

  return { errors, value };
}

/* ---------------- Public: GET /api/banners ---------------- */
export const publicBannerRouter = express.Router();

publicBannerRouter.get('/', async (_req, res, next) => {
  try {
    const banners = (await getAllBanners())
      .filter((b) => b.isActive)
      .map((b) => pick(b, PUBLIC_FIELDS));
    res.json({ banners });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Admin (mounted behind requireAdmin): /api/admin/banners ---------------- */
export const adminBannerRouter = express.Router();

adminBannerRouter.get('/', async (_req, res, next) => {
  try {
    res.json({ banners: await getAllBanners(), defaults: BANNER_DEFAULTS });
  } catch (err) {
    next(err);
  }
});

adminBannerRouter.put('/:key', async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!BANNER_KEYS.includes(key)) {
      return res.status(404).json({ message: 'Banner not found' });
    }
    const { errors, value } = validateBanner(req.body || {}, key);
    if (errors.length) {
      return res.status(400).json({ message: errors.join(' '), errors });
    }
    await Banner.findOneAndUpdate({ key }, value, {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true
    });
    const banner = (await getAllBanners()).find((b) => b.key === key);
    res.json({ banner });
  } catch (err) {
    next(err);
  }
});
