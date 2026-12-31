import jwt from 'jsonwebtoken';
import User from '../database/models/User.js';

/**
 * Customer login tokens are marked with their own "audience", so they are kept apart from admin tokens:
 *   - an admin token is NOT accepted here (no customer audience)
 *   - a customer token is NOT accepted by requireAdmin (the account's role is not "admin")
 */
export const CUSTOMER_TOKEN_AUDIENCE = 'skinora-customer';
export const CUSTOMER_TOKEN_LIFETIME = '7d';

export function signCustomerToken(user) {
  return jwt.sign({ id: String(user._id), role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: CUSTOMER_TOKEN_LIFETIME,
    audience: CUSTOMER_TOKEN_AUDIENCE
  });
}

/** Lets the request continue only for a logged-in CUSTOMER. Sets req.customer (without the password hash). */
export async function requireCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: 'Please log in to continue.', code: 'LOGIN_REQUIRED' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, { audience: CUSTOMER_TOKEN_AUDIENCE });
    const user = await User.findById(payload.id).select('-passwordHash');
    if (!user || user.role !== 'customer') {
      return res.status(401).json({ message: 'Please log in to continue.', code: 'LOGIN_REQUIRED' });
    }

    req.customer = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ message: 'Your session has expired. Please log in again.', code: 'LOGIN_REQUIRED' });
  }
}
