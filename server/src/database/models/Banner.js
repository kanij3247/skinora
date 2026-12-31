import mongoose from 'mongoose';
import { BANNER_KEYS } from '../../config/homepageBannerDefaults.js';

/**
 * A homepage promotional banner (hero carousel slide). Only image PATHS are stored here
 * (e.g. /uploads/banners/1700000000000-abc123-photo.jpg) — never the image files themselves.
 */
const bannerImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 300 },
    caption: { type: String, trim: true, default: '', maxlength: 80 }
  },
  { _id: false }
);

const bannerButtonSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: '', maxlength: 40 },
    link: { type: String, trim: true, default: '', maxlength: 300 }
  },
  { _id: false }
);

const bannerSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, enum: BANNER_KEYS },
    position: { type: Number, required: true },
    eyebrow: { type: String, trim: true, default: '', maxlength: 60 },
    heading: { type: String, required: true, trim: true, maxlength: 80 },
    headingHighlight: { type: String, trim: true, default: '', maxlength: 40 },
    description: { type: String, trim: true, default: '', maxlength: 300 },
    primaryButton: { type: bannerButtonSchema, required: true },
    secondaryButton: { type: bannerButtonSchema, default: () => ({}) },
    images: {
      type: [bannerImageSchema],
      validate: [(arr) => arr.length === 2, 'A banner needs exactly 2 images']
    },
    specs: { type: [String], default: [] },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Banner', bannerSchema);
