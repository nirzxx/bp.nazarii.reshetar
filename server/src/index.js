import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { db, initDb } from './db.js';
import { sendError } from './apiResponse.js';
import { createQuizzesRouter } from './routes/quizzes.js';
import { createCoursesRouter } from './routes/courses.js';
import { createAuthRouter } from './routes/auth.js';

const app = express();
const isProduction = String(process.env.NODE_ENV || '').toLowerCase() === 'production';
const CORS_ORIGINS = String(process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function normalizeOrigin(value) {
  const raw = String(value || '').trim().replace(/\/$/, '');
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    return `${parsed.protocol}//${parsed.host}`.toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

const NORMALIZED_CORS_ORIGINS = CORS_ORIGINS.map(normalizeOrigin);

app.use(cors({
  origin: (origin, callback) => {
    // Native mobile requests typically don't send Origin.
    if (!origin) return callback(null, true);
    if (NORMALIZED_CORS_ORIGINS.length === 0) {
      if (isProduction) {
        console.warn('Blocked by CORS: CORS_ORIGINS is empty in production');
        return callback(null, false);
      }
      return callback(null, true);
    }
    const normalizedOrigin = normalizeOrigin(origin);
    if (NORMALIZED_CORS_ORIGINS.includes(normalizedOrigin)) return callback(null, true);
    console.warn(`Blocked by CORS: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ charset: 'utf-8' }));
app.use(express.text({ charset: 'utf-8' }));
app.use(express.urlencoded({ extended: true, charset: 'utf-8' }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_MODE = String(process.env.UPLOADS_MODE || 'local').toLowerCase();
const uploadsEnabled = UPLOADS_MODE !== 'links-only';
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve(__dirname, '../uploads');

if (uploadsEnabled) {
  // Use Docker upload path when explicitly set, otherwise use local project uploads dir.
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

if (uploadsEnabled) {
  // Serve uploaded files
  app.use('/uploads', express.static(UPLOAD_DIR));
}

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/auth', createAuthRouter(db));
app.use('/', createCoursesRouter(db));
app.use('/', createQuizzesRouter(db));

// Multer storage (enabled only in local upload mode)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_');
    cb(null, safeName);
  }
});
const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.UPLOAD_MAX_BYTES || 10 * 1024 * 1024),
  },
});

function getPublicBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) {
    return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers.host;
  return `${proto}://${host}`;
}

if (uploadsEnabled) {
  // Simple upload page for manual uploads (web)
  app.get('/upload', (_req, res) => {
    res.set('Content-Type', 'text/html');
    res.send(`<!doctype html>
    <html><head><meta charset="utf-8"><title>Upload</title></head>
    <body style="font-family: sans-serif; padding: 20px;">
      <h3>Upload attachment</h3>
      <form action="/upload" method="post" enctype="multipart/form-data">
        <input type="file" name="file" />
        <button type="submit">Upload</button>
      </form>
    </body></html>`);
  });

  // File upload endpoint
  app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return sendError(res, 400, 'No file', 'FILE_REQUIRED');
    const url = `/uploads/${req.file.filename}`;
    const absoluteUrl = `${getPublicBaseUrl(req)}${url}`;
    res.status(201).json({ url, absoluteUrl });
  });
} else {
  app.get('/upload', (_req, res) => sendError(res, 501, 'Uploads are disabled (links-only mode)', 'UPLOADS_DISABLED'));
  app.post('/upload', (_req, res) => sendError(res, 501, 'Uploads are disabled (links-only mode)', 'UPLOADS_DISABLED'));
}

const PORT = process.env.PORT || 4000;

initDb()
  .then(() => {
    const server = app.listen(PORT, '0.0.0.0', () => console.log(`Server listening on ${PORT} (all interfaces)`));
    server.on('error', (error) => {
      if (error?.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Stop the existing server or change PORT.`);
        process.exit(1);
      }
      console.error('Server failed to start:', error);
      process.exit(1);
    });
  })
  .catch((error) => {
    console.error('Failed to initialize database:', error);
    process.exit(1);
  });
