/**
 * Shared validation rules for admin-editable content (banners).
 */

/** Internal page links ("/shop?..."), or full web addresses (https://...). Nothing else (no javascript: etc.). */
export const SAFE_LINK = /^(\/(?!\/)[^\s<>"']*|https?:\/\/[^\s<>"']+)$/i;

/** Images must be files served by this site: /images/... (built-in) or /uploads/... (uploaded). */
export const SAFE_IMAGE_PATH = /^\/(images|uploads)\/[A-Za-z0-9._\-/]+\.(jpe?g|png|webp|gif)$/i;

export const isSafeImagePath = (p) => typeof p === 'string' && SAFE_IMAGE_PATH.test(p) && !p.includes('..');

/** Trimmed string, or '' for anything that is not a string. */
export const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Checks a button { label, link }. Pushes readable problems into `errors`.
 * required=false: both empty is fine (button hidden).
 */
export function checkButton(btn, name, required, errors) {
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
}
