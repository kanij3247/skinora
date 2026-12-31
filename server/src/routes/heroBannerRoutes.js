import express from 'express';
import HeroBanner from '../database/models/HeroBanner.js';
import {
  HERO_BANNER_DEFAULTS,
  HERO_BANNER_KEY,
  HERO_BUTTON_STYLES,
  HERO_HEIGHTS,
  HERO_LIMITS,
  HERO_MAX_OVERLAY,
  HERO_TEXT_ALIGNS,
  HERO_TEXT_POSITIONS
} from '../config/heroBannerDefaults.js';
import { checkButton, isSafeImagePath, str } from '../config/validationRules.js';

/**
 * The ONE homepage hero banner.
 *   Public:  GET /api/hero-banner         → { banner } (banner is null when it is hidden)
 *   Admin:   GET /api/admin/hero-banner   → { banner, defaults, isCustomized, updatedAt }
 *            PUT /api/admin/hero-banner   → saves the banner (admin login required)
 */

export const HERO_FIELDS = Object.keys(HERO_BANNER_DEFAULTS);
const HEX = /^#[0-9a-f]{6}$/i;

const pick = (obj) => Object.fromEntries(HERO_FIELDS.map((f) => [f, obj[f] ?? HERO_BANNER_DEFAULTS[f]]));

/** The saved banner, or the original settings if it has never been saved. */
async function getHeroBanner() {
  const doc = await HeroBanner.findOne({ key: HERO_BANNER_KEY }).lean();
  return doc
    ? { banner: pick(doc), isCustomized: true, updatedAt: doc.updatedAt }
    : { banner: { ...HERO_BANNER_DEFAULTS }, isCustomized: false, updatedAt: null };
}

/** Checks and cleans what the dashboard sent. Returns { errors, value }. */
export function validateHeroBanner(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  const value = {
    isActive: b.isActive !== false,
    desktopImage: str(b.desktopImage),
    mobileImage: str(b.mobileImage),
    imageAlt: str(b.imageAlt),
    eyebrow: str(b.eyebrow),
    heading: str(b.heading),
    headingHighlight: str(b.headingHighlight),
    description: str(b.description),
    buttonLabel: str(b.buttonLabel),
    buttonLink: str(b.buttonLink),
    textAlign: str(b.textAlign),
    textPosition: str(b.textPosition),
    textColor: str(b.textColor).toLowerCase(),
    backgroundColor: str(b.backgroundColor).toLowerCase(),
    overlayColor: str(b.overlayColor).toLowerCase(),
    overlayOpacity: Number(b.overlayOpacity),
    buttonStyle: str(b.buttonStyle),
    height: str(b.height)
  };

  const names = {
    eyebrow: 'Small label',
    heading: 'Heading',
    headingHighlight: 'Word shown in italics',
    description: 'Description',
    imageAlt: 'Image description'
  };
  Object.entries(names).forEach(([field, name]) => {
    if (value[field].length > HERO_LIMITS[field]) errors.push(`${name} must be ${HERO_LIMITS[field]} characters or fewer.`);
  });
  if (value.headingHighlight && !value.heading.includes(value.headingHighlight)) {
    errors.push('The word shown in italics must appear exactly as written in the heading (or leave it empty).');
  }

  checkButton({ label: value.buttonLabel, link: value.buttonLink }, 'Button', false, errors);

  [['desktopImage', 'Desktop image'], ['mobileImage', 'Mobile image']].forEach(([field, name]) => {
    if (value[field] && !isSafeImagePath(value[field])) {
      errors.push(`${name}: please upload an image (JPG, PNG, WebP or GIF).`);
    }
  });

  if (!HERO_TEXT_ALIGNS.includes(value.textAlign)) errors.push('Text alignment must be left, center or right.');
  if (!HERO_TEXT_POSITIONS.includes(value.textPosition)) errors.push('Text position must be left, center or right.');
  if (!HERO_BUTTON_STYLES.includes(value.buttonStyle)) errors.push('Please choose a button style.');
  if (!HERO_HEIGHTS.includes(value.height)) errors.push('Please choose a banner height.');
  if (!HEX.test(value.textColor)) errors.push('Text colour must be a colour like #8b2f39.');
  if (!HEX.test(value.overlayColor)) errors.push('Overlay colour must be a colour like #1d1716.');
  if (value.backgroundColor && !HEX.test(value.backgroundColor)) {
    errors.push('Background colour must be a colour like #f8ede7 (or leave it empty).');
  }
  if (!Number.isInteger(value.overlayOpacity) || value.overlayOpacity < 0 || value.overlayOpacity > HERO_MAX_OVERLAY) {
    errors.push(`Overlay strength must be a whole number from 0 to ${HERO_MAX_OVERLAY}.`);
  }

  return { errors, value };
}

/* ---------------- Public: GET /api/hero-banner ---------------- */
export const publicHeroBannerRouter = express.Router();

publicHeroBannerRouter.get('/', async (_req, res, next) => {
  try {
    const { banner } = await getHeroBanner();
    // A hidden banner is not sent at all, so the homepage shows no empty space.
    res.set('Cache-Control', 'no-cache');
    res.json({ banner: banner.isActive ? banner : null });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Admin (mounted behind requireAdmin): /api/admin/hero-banner ---------------- */
export const adminHeroBannerRouter = express.Router();

adminHeroBannerRouter.get('/', async (_req, res, next) => {
  try {
    res.json({ ...(await getHeroBanner()), defaults: HERO_BANNER_DEFAULTS });
  } catch (err) {
    next(err);
  }
});

adminHeroBannerRouter.put('/', async (req, res, next) => {
  try {
    const { errors, value } = validateHeroBanner(req.body);
    if (errors.length) {
      return res.status(400).json({ message: errors.join(' '), errors });
    }
    // Upsert the single record: there is never more than one homepage hero banner.
    await HeroBanner.findOneAndUpdate(
      { key: HERO_BANNER_KEY },
      { $set: value, $setOnInsert: { key: HERO_BANNER_KEY } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(await getHeroBanner());
  } catch (err) {
    next(err);
  }
});
