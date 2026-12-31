import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import rateLimit from 'express-rate-limit';

import { connectDB } from './database/databaseConnection.js';
import { ensureSeeded } from './database/sampleData.js';
import adminLoginRoutes from './routes/adminLoginRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import adminDashboardRoutes from './routes/adminDashboardRoutes.js';
import customerAccountRoutes from './routes/customerAccountRoutes.js';
import { publicBannerRouter } from './routes/homepageBannerRoutes.js';
import { publicHeroBannerRouter } from './routes/heroBannerRoutes.js';
import { publicPaymentRouter } from './routes/paymentRoutes.js';
import paymentSimulatorRoutes from './routes/paymentSimulatorRoutes.js';
import aiChatRoutes from './routes/aiChatRoutes.js';
import { getUploadsRoot, IMAGE_FOLDERS } from './middleware/imageUpload.js';

dotenv.config();

if (!process.env.JWT_SECRET) {
  console.error('[Server] JWT_SECRET is not set. Add it to server/.env (see server/.env.example).');
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN
      ? process.env.CLIENT_ORIGIN.split(',').map((s) => s.trim())
      : true,
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', apiLimiter);

// Uploaded images: server/uploads/products/… and server/uploads/banners/…
// (older uploads directly inside server/uploads/ keep working)
const uploadsPath = getUploadsRoot();
for (const folder of IMAGE_FOLDERS) fs.mkdirSync(path.join(uploadsPath, folder), { recursive: true });
app.use(
  '/uploads',
  express.static(uploadsPath, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff')
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'Skinora', tagline: 'Because Real Matters' });
});

app.use('/api/auth', adminLoginRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/public', contactRoutes);
app.use('/api/banners', publicBannerRouter);
app.use('/api/hero-banner', publicHeroBannerRouter);
app.use('/api/payments', publicPaymentRouter);
app.use('/api/admin', adminDashboardRoutes);
app.use('/api/customer', customerAccountRoutes);
app.use('/api/ai', aiChatRoutes);
// Local payment simulation (answers 404 unless SSLCOMMERZ_SIMULATOR=true)
app.use('/sslcommerz-simulator', paymentSimulatorRoutes);

// Serve production React build when present
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('[Error]', err.message);
  let status = err.status || 500;
  let message = err.message || 'Internal server error';

  // Bad input from the browser is the user's to fix (400), not a server crash (500).
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(' ') || 'Some fields are invalid.';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}.`;
  }

  res.status(status).json({ message });
});

connectDB()
  .then(async (dbInfo) => {
    await ensureSeeded({ force: false });
    app.listen(PORT, () => {
      console.log(`[Server] Skinora API listening on http://localhost:${PORT} (${dbInfo.mode} DB)`);
    });
  })
  .catch((err) => {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  });
