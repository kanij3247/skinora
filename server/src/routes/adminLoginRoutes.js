import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../database/models/User.js';
import { requireAdmin } from '../middleware/adminAuthentication.js';

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    // Only admin accounts can sign in here (customer accounts use /api/customer/login)
    if (!user || user.role !== 'admin') {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const secret = process.env.JWT_SECRET;
    const token = jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ user: req.user });
});

export default router;
