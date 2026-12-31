import express from 'express';
import ContactMessage from '../database/models/ContactMessage.js';

const router = express.Router();

// Contact form: POST /api/public/contact → saved as a ContactMessage, shown in Admin Dashboard → Inbox.
// (The newsletter sign-up and all subscriber features were removed on 18 Dec 2026.)

router.post('/contact', async (req, res, next) => {
  try {
    const { name, phone, email, subject, message } = req.body;
    if (!name || !message) {
      return res.status(400).json({ message: 'Name and message are required' });
    }

    const created = await ContactMessage.create({
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : '',
      email: email ? String(email).trim() : '',
      subject: subject ? String(subject).trim() : 'Skincare Guidance',
      message: String(message).trim()
    });

    res.status(201).json({
      message: 'Your message has been received. Our skincare team will reply shortly.',
      contactMessage: created
    });
  } catch (err) {
    next(err);
  }
});

export default router;
