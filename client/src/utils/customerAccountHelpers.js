/**
 * Customer account helpers for the website.
 * The checks here only give quick, friendly messages — the server checks everything again
 * (server/src/config/customerValidation.js).
 */

export const PASSWORD_MIN = 8;

/** Bangladesh mobile number → "01XXXXXXXXX", or null. Accepts +880 / 880 prefixes, spaces and dashes. */
export function normalizeBdPhone(v) {
  let digits = String(v || '').replace(/[\s\-().]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith('880')) digits = '0' + digits.slice(3);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

export function passwordProblem(pw) {
  if (!pw || pw.length < PASSWORD_MIN) return `At least ${PASSWORD_MIN} characters.`;
  if (pw.length > 72) return 'At most 72 characters.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use at least one letter and one number.';
  return '';
}

/** Problems with the registration form, by field name ({} = all good). */
export function registrationProblems(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Please enter your full name.';
  else if (f.name.trim().length > 60) e.name = 'Name must be 60 characters or fewer.';
  if (!f.email.trim()) e.email = 'Email address is required.';
  else if (!isValidEmail(f.email)) e.email = 'Please enter a valid email address.';
  if (!f.phone.trim()) e.phone = 'Mobile number is required.';
  else if (!normalizeBdPhone(f.phone)) e.phone = 'Enter a valid Bangladesh mobile number, e.g. 01712345678.';
  const pw = passwordProblem(f.password);
  if (pw) e.password = pw;
  if (!f.confirmPassword) e.confirmPassword = 'Please type your password again.';
  else if (f.password !== f.confirmPassword) e.confirmPassword = 'Passwords do not match.';
  return e;
}

export const ORDER_STEPS = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
