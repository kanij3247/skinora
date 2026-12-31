import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Folders inside the uploads directory that admins may upload into. */
export const IMAGE_FOLDERS = ['products', 'banners'];

/** Maximum size of one uploaded image. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/jpg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif']
};

/**
 * Where uploaded files are stored. Defaults to server/uploads.
 * (UPLOADS_DIR can point somewhere else, e.g. for automated tests.)
 */
export function getUploadsRoot() {
  return process.env.UPLOADS_DIR
    ? path.resolve(process.env.UPLOADS_DIR)
    : path.resolve(__dirname, '../../uploads');
}

/** Checks the first bytes of a file so a renamed non-image cannot pass as an image. */
function looksLikeImage(buf) {
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isGif = ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii'));
  const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isGif || isWebp;
}

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const dir = path.join(getUploadsRoot(), req.uploadFolder);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    let ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.jpeg') ext = '.jpg';
    const base =
      path
        .basename(file.originalname, path.extname(file.originalname))
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'image';
    cb(null, `${Date.now()}-${crypto.randomBytes(3).toString('hex')}-${base}${ext}`);
  }
});

const singleImage = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ALLOWED_TYPES[file.mimetype];
    if (allowedExts && allowedExts.includes(ext)) cb(null, true);
    else cb(Object.assign(new Error('Only JPG, PNG, WebP and GIF images are allowed.'), { status: 400 }));
  }
}).single('image');

/**
 * POST handler: upload ONE image (form field "image") into ?folder=products (default) or ?folder=banners.
 * Responds 201 { url, size, folder }. Must be mounted behind requireAdmin.
 */
export function handleImageUpload(req, res) {
  const folder = String(req.query.folder || 'products');
  if (!IMAGE_FOLDERS.includes(folder)) {
    return res.status(400).json({ message: `Invalid upload folder. Use one of: ${IMAGE_FOLDERS.join(', ')}.` });
  }
  req.uploadFolder = folder;

  singleImage(req, res, (err) => {
    if (err) {
      let status = err.status || (err instanceof multer.MulterError ? 400 : 500);
      let message = err.message;
      if (err.code === 'LIMIT_FILE_SIZE') message = 'This image is too large. The maximum size is 5 MB.';
      if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
        message = 'Please upload one image at a time (form field "image").';
        status = 400;
      }
      return res.status(status).json({ message });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    // Reject files whose content is not really an image (the rejected upload itself is removed).
    const header = Buffer.alloc(12);
    const fd = fs.openSync(req.file.path, 'r');
    fs.readSync(fd, header, 0, 12, 0);
    fs.closeSync(fd);
    if (!looksLikeImage(header)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: 'This file is not a valid image.' });
    }

    res.status(201).json({ url: `/uploads/${folder}/${req.file.filename}`, size: req.file.size, folder });
  });
}
