/**
 * The three homepage promotional banners (hero carousel slides 2–4), exactly as originally designed.
 * Used until a banner is first saved from the Admin Dashboard, and for "Restore original".
 * Each banner shows TWO images side by side (square, 1:1) with a short caption under each.
 */
export const BANNER_KEYS = ['brighten', 'spf', 'calm'];

export const BANNER_DEFAULTS = {
  brighten: {
    key: 'brighten',
    position: 1,
    name: 'Cleanse & Brighten',
    eyebrow: 'Morning & Evening Ritual',
    heading: 'Cleanse & Brighten',
    headingHighlight: 'Brighten',
    description:
      'Gentle low-pH cleansing paired with niacinamide and tranexamic clarity for calm, even tone.',
    primaryButton: { label: 'Shop brightening', link: '/shop?concern=Brightening' },
    secondaryButton: { label: 'View cleansers', link: '/shop?category=Cleanser' },
    images: [
      { url: '/images/prod-cleanser-gel.jpg', caption: 'Step 1 · Low pH Gel Cleanser' },
      { url: '/images/prod-serum-vitc.jpg', caption: 'Step 2 · Brightening Serum' }
    ],
    specs: ['Dermatologist-loved actives', 'Inside Dhaka ৳70 · Outside ৳120'],
    isActive: true
  },
  spf: {
    key: 'spf',
    position: 2,
    name: 'Barrier & Sun Protection',
    eyebrow: 'Daily UV Defense',
    heading: 'Barrier & Sun Protection',
    headingHighlight: 'Sun',
    description:
      'Weightless rice-probiotic SPF50+ and ceramide relief creams that feel breathable in humid weather.',
    primaryButton: { label: 'Shop sunscreens', link: '/shop?category=Sunscreen' },
    secondaryButton: { label: 'Shop moisturizers', link: '/shop?category=Moisturizer' },
    images: [
      { url: '/images/prod-moisturizer-ceramide.jpg', caption: 'Step 3 · Barrier Relief Cream' },
      { url: '/images/prod-sunscreen-fluid.jpg', caption: 'Step 4 · Weightless SPF50+' }
    ],
    specs: ['Zero white cast formulas', '100% authentic sourcing'],
    isActive: true
  },
  calm: {
    key: 'calm',
    position: 3,
    name: 'Soothe & Restore',
    eyebrow: 'Sensitive Skin Edit',
    heading: 'Soothe & Restore',
    headingHighlight: 'Restore',
    description:
      'Heartleaf, Madagascar centella, and five-ceramide comfort designed for over-stressed skin.',
    primaryButton: { label: 'Shop barrier repair', link: '/shop?concern=Barrier+Repair' },
    secondaryButton: { label: 'Explore all', link: '/shop' },
    images: [
      { url: '/images/story-textures.jpg', caption: 'Calming Cream & Gel Textures' },
      { url: '/images/prod-serum-vitc.jpg', caption: 'Centella & Peptide Ampoules' }
    ],
    specs: ['Clear ingredient breakdown', 'Guided routine support'],
    isActive: true
  }
};
