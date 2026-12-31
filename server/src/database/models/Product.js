import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true }, // e.g., "50ml", "150ml", "30ml"
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 25 },
    sku: { type: String, trim: true }
  },
  { _id: true }
);

/** A category or routine step: any short name. No comma, because the shop's address uses it (?category=Serum,Toner). */
const shortName = (what) => ({
  type: String,
  required: [true, `Please enter a ${what}.`],
  trim: true,
  maxlength: [40, `The ${what} can have at most 40 characters.`],
  validate: [(name) => !/,/.test(name), `Please do not use a comma in the ${what}.`]
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    // The admin may type a new category or routine step in the product form (see shortName above)
    category: shortName('category'),
    routineStep: shortName('routine step'),
    featuredGroup: {
      type: String,
      enum: ['essentials', 'treatments'],
      default: 'essentials'
    },
    shortSummary: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    images: { type: [String], default: [] },
    // Discount in percent for every size of this product (0 = no discount). The sizes keep their
    // regular price; the price to pay is worked out in services/productPricing.js.
    discountPercent: { type: Number, min: 0, max: 90, default: 0 },
    variants: {
      type: [variantSchema],
      validate: [(arr) => arr.length > 0, 'Product must have at least one variant']
    },
    skinTypes: {
      type: [String],
      default: ['Normal', 'Combination']
    },
    concerns: {
      type: [String],
      default: ['Hydration']
    },
    keyActives: { type: String, trim: true, default: '' },
    benefits: { type: String, trim: true, default: '' },
    howToUse: { type: String, trim: true, default: '' },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 100 }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

productSchema.virtual('minPrice').get(function () {
  if (!this.variants?.length) return 0;
  return Math.min(...this.variants.map((v) => v.price));
});

productSchema.virtual('totalStock').get(function () {
  if (!this.variants?.length) return 0;
  return this.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
});

productSchema.index({ name: 'text', brand: 'text', shortSummary: 'text', keyActives: 'text' });

export default mongoose.model('Product', productSchema);
