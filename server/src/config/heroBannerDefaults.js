/**
 * The ONE homepage hero banner — original settings.
 *
 * The website shows these until an admin saves the banner for the first time from
 * Admin Dashboard → "Homepage Hero Banner". After that, the saved record in MongoDB
 * (collection "herobanners", key "main") is used instead. "Restore original" in the
 * dashboard fills the form with these values again.
 */

export const HERO_BANNER_KEY = 'main';

export const HERO_TEXT_ALIGNS = ['left', 'center', 'right'];
export const HERO_TEXT_POSITIONS = ['left', 'center', 'right'];
export const HERO_BUTTON_STYLES = ['wine', 'outline', 'gold', 'light'];
export const HERO_HEIGHTS = ['compact', 'standard', 'tall', 'full'];
export const HERO_MAX_OVERLAY = 80;

export const HERO_LIMITS = {
  eyebrow: 60,
  heading: 120,
  headingHighlight: 40,
  description: 400,
  buttonLabel: 40,
  buttonLink: 300,
  imageAlt: 140
};

export const HERO_BANNER_DEFAULTS = Object.freeze({
  isActive: true,

  // Images (paths on this site). Empty = no image, the background colour is shown instead.
  desktopImage: '',
  mobileImage: '',
  imageAlt: '',

  // Text — every field may be left empty
  eyebrow: 'Skinora · Minimalist Skincare',
  heading: 'Because Real Matters.',
  headingHighlight: 'Real',
  description:
    'Honest, gentle skincare chosen for real skin — authentic formulas, clear ingredients and a simple routine that respects your barrier. Delivered across Bangladesh with cash on delivery.',
  buttonLabel: 'Explore Skincare',
  buttonLink: '/shop',

  // Design
  textAlign: 'center',
  textPosition: 'center',
  textColor: '#8b2f39',
  backgroundColor: '#f8ede7',
  overlayColor: '#1d1716',
  overlayOpacity: 25,
  buttonStyle: 'wine',
  height: 'tall'
});
