/** Shared image helpers for the Admin Dashboard (checks happen again on the server). */

export const MAX_IMAGE_MB = 5;
export const ACCEPT_IMAGES = '.jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif';

const ALLOWED_EXT = /\.(jpe?g|png|webp|gif)$/i;
const ALLOWED_MIME = /^image\/(jpeg|jpg|png|webp|gif)$/i;

/** Returns an error message, or '' if the file is acceptable. */
export function checkImageFile(file) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_EXT.test(file.name) || !ALLOWED_MIME.test(file.type)) {
    return `"${file.name}" is not a supported image. Please use JPG, PNG, WebP or GIF.`;
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    return `"${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)} MB. The maximum is ${MAX_IMAGE_MB} MB — please use a smaller image.`;
  }
  return '';
}

/** Reads the pixel size of a local image file. Resolves to { width, height } or null. */
export function readImageSize(previewUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = previewUrl;
  });
}

/** A friendly note when an image is smaller than recommended or not square. */
export function sizeAdvice(size, minSide = 800) {
  if (!size) return '';
  const notes = [];
  if (Math.min(size.width, size.height) < minSide) {
    notes.push(`small (${size.width}×${size.height}px) — it may look blurry; ${minSide}×${minSide}px or larger is recommended`);
  }
  const ratio = size.width / size.height;
  if (ratio < 0.8 || ratio > 1.25) {
    notes.push('not square — the edges will be cropped to fit');
  }
  return notes.length ? `Note: this image is ${notes.join(' and ')}.` : '';
}

export const formatBytes = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

let counter = 0;
export const newId = () => `img-${Date.now()}-${counter++}`;
