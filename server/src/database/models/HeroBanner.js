import mongoose from 'mongoose';
import {
  HERO_BUTTON_STYLES,
  HERO_HEIGHTS,
  HERO_LIMITS as L,
  HERO_MAX_OVERLAY,
  HERO_TEXT_ALIGNS,
  HERO_TEXT_POSITIONS
} from '../../config/heroBannerDefaults.js';

/**
 * The homepage hero banner — exactly ONE record (key "main"); the unique key makes a second one impossible.
 * Images are stored as PATHS only (e.g. /uploads/banners/1700000000000-ab12cd-photo.jpg).
 * This is separate from the older 3-banner "Banner" model, which is kept untouched.
 */
const HEX = /^#[0-9a-f]{6}$/i;

const heroBannerSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    isActive: { type: Boolean, default: true },

    desktopImage: { type: String, trim: true, default: '' },
    mobileImage: { type: String, trim: true, default: '' },
    imageAlt: { type: String, trim: true, default: '', maxlength: L.imageAlt },

    eyebrow: { type: String, trim: true, default: '', maxlength: L.eyebrow },
    heading: { type: String, trim: true, default: '', maxlength: L.heading },
    headingHighlight: { type: String, trim: true, default: '', maxlength: L.headingHighlight },
    description: { type: String, trim: true, default: '', maxlength: L.description },
    buttonLabel: { type: String, trim: true, default: '', maxlength: L.buttonLabel },
    buttonLink: { type: String, trim: true, default: '', maxlength: L.buttonLink },

    textAlign: { type: String, enum: HERO_TEXT_ALIGNS, default: 'center' },
    textPosition: { type: String, enum: HERO_TEXT_POSITIONS, default: 'center' },
    textColor: { type: String, match: HEX, default: '#8b2f39' },
    backgroundColor: { type: String, default: '', validate: (v) => v === '' || HEX.test(v) },
    overlayColor: { type: String, match: HEX, default: '#1d1716' },
    overlayOpacity: { type: Number, min: 0, max: HERO_MAX_OVERLAY, default: 25 },
    buttonStyle: { type: String, enum: HERO_BUTTON_STYLES, default: 'wine' },
    height: { type: String, enum: HERO_HEIGHTS, default: 'tall' }
  },
  { timestamps: true }
);

export default mongoose.model('HeroBanner', heroBannerSchema);
