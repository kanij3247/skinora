/**
 * Validation rules for customer accounts (registration, login, profile).
 * Used only by the backend — the website repeats the same checks for friendly messages,
 * but these are the rules that really count.
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt only uses the first 72 bytes

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Trimmed, lower-case email ('' for anything that is not a string). */
export const normalizeEmail = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

export const isValidEmail = (email) => email.length <= 254 && EMAIL_RE.test(email);

/**
 * Bangladesh mobile number → "01XXXXXXXXX" (11 digits), or null if it is not valid.
 * Accepts 01712345678, 01712-345678, +8801712345678, 8801712345678.
 * Operator prefixes 013–019 are valid.
 */
export function normalizeBdPhone(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  let digits = String(v).replace(/[\s\-().]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith('880')) digits = '0' + digits.slice(3);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** Returns a problem message, or '' if the password is acceptable. */
export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX) {
    return `Password must be ${PASSWORD_MAX} characters or fewer.`;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must contain at least one letter and one number.';
  }
  return '';
}

/** Trimmed name with single spaces, or '' . */
export const normalizeName = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

export function nameProblem(name) {
  if (name.length < 2) return 'Please enter your full name.';
  if (name.length > 60) return 'Name must be 60 characters or fewer.';
  return '';
}
