import express from 'express';
import rateLimit from 'express-rate-limit';
import { askSkinora, checkConversation, isChatEnabled, MAX_QUESTION_LENGTH } from '../services/aiChatService.js';

/**
 * The "Ask Skinora" AI chat box (Google Gemini). The work is done in services/aiChatService.js.
 *   GET  /api/ai/config   is the chat switched on? (GEMINI_API_KEY in server/.env)
 *   POST /api/ai/chat     { messages: [{ role, text }] } → { reply, products }
 * Nothing of the conversation is saved.
 */
const router = express.Router();

// Keeps the free Gemini limit from being used up by one visitor.
const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'You have asked many questions. Please wait a few minutes and try again.' }
});

router.get('/config', (_req, res) => {
  res.json({ enabled: isChatEnabled(), maxLength: MAX_QUESTION_LENGTH });
});

router.post('/chat', chatLimiter, async (req, res, next) => {
  try {
    const { messages, error } = checkConversation(req.body?.messages);
    if (error) return res.status(400).json({ message: error });
    res.json(await askSkinora(messages));
  } catch (err) {
    next(err);
  }
});

export default router;
