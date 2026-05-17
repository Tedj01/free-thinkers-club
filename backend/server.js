require('dotenv').config();

const express = require('express');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const {
  createSessionToken,
  checkAdminCredentials,
  getConfiguredAdminUsername,
  getAdminFromRequest,
  setAdminCookie,
  clearAdminCookie,
} = require('./lib/auth');
const { notifyNewPaper, notifyNewReview } = require('./lib/email');
const {
  CATEGORIES,
  parseTags,
  formatPublicationDate,
  averageRating,
  collectAllReviews,
  filterPapers,
} = require('./lib/papers');

const app = express();
const PORT = process.env.PORT || 3001;
const PERSIST_ROOT = process.env.PERSIST_PATH || __dirname;
const DATA_FILE = path.join(PERSIST_ROOT, 'data', 'papers.json');
const UPLOADS_DIR = path.join(PERSIST_ROOT, 'uploads');

function normalizeOrigin(url) {
  return url.replace(/\/$/, '');
}

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => normalizeOrigin(o.trim()))
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (allowedOrigins.includes(normalized)) return true;
  if (process.env.ALLOW_CF_PAGES === 'true') {
    try {
      const host = new URL(origin).hostname;
      if (host.endsWith('.pages.dev') || host.endsWith('.cloudflare.dev')) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.set('trust proxy', 1);

[UPLOADS_DIR, path.dirname(DATA_FILE)].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '[]', 'utf8');
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'));
  },
});

app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(UPLOADS_DIR));

function readPapers() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writePapers(papers) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(papers, null, 2), 'utf8');
}

function requireAdmin(req, res, next) {
  if (!getAdminFromRequest(req)) {
    return res.status(401).json({ error: 'Admin login required' });
  }
  next();
}

function enrichPaper(paper) {
  return {
    ...paper,
    category: paper.category || 'Other',
    tags: paper.tags || [],
    averageRating: averageRating(paper.comments),
    reviewCount: (paper.comments || []).length,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, version: 2, service: 'api', features: ['admin', 'categories', 'tags', 'reviews', 'email'] });
});

app.get('/api/meta', (req, res) => {
  const papers = readPapers();
  const tagSet = new Set();
  papers.forEach((p) => (p.tags || []).forEach((t) => tagSet.add(t)));

  res.json({
    categories: CATEGORIES,
    tags: [...tagSet].sort(),
    isAdmin: getAdminFromRequest(req),
    adminUsername: getConfiguredAdminUsername(),
    emailConfigured: Boolean(process.env.SMTP_HOST && process.env.ADMIN_EMAIL),
  });
});

app.get('/api/admin/session', (req, res) => {
  res.json({ isAdmin: getAdminFromRequest(req) });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};

  if (!process.env.ADMIN_PASSWORD) {
    return res.status(503).json({
      error: 'Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD in .env',
    });
  }

  if (!checkAdminCredentials(username, password)) {
    return res.status(401).json({
      error: 'Invalid username or password',
      hint: `Use username "${getConfiguredAdminUsername()}". If you changed .env, restart the API server.`,
    });
  }

  const token = createSessionToken();
  setAdminCookie(res, token);
  res.json({ success: true, isAdmin: true, token });
});

app.post('/api/admin/logout', (_req, res) => {
  clearAdminCookie(res);
  res.json({ success: true, isAdmin: false });
});

app.get('/api/papers', (req, res) => {
  const { category, tag } = req.query;
  const papers = filterPapers(readPapers(), { category, tag }).map(enrichPaper);
  res.json(papers);
});

app.get('/api/reviews', (_req, res) => {
  res.json(collectAllReviews(readPapers()));
});

app.get('/api/papers/:id', (req, res) => {
  const paper = readPapers().find((p) => p.id === req.params.id);
  if (!paper) return res.status(404).json({ error: 'Paper not found' });
  res.json(enrichPaper(paper));
});

app.post('/api/papers', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'PDF file is required' });
    }

    const { title, authors, abstract, category, tags } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const cat = CATEGORIES.includes(category) ? category : 'Other';
    const publishedAt = new Date().toISOString();
    const paper = {
      id: uuidv4(),
      title: title.trim(),
      authors: (authors || '').trim(),
      abstract: (abstract || '').trim(),
      category: cat,
      tags: parseTags(tags),
      pdfFilename: req.file.filename,
      pdfOriginalName: req.file.originalname,
      publishedAt,
      publishedAtDisplay: formatPublicationDate(publishedAt),
      comments: [],
    };

    const papers = readPapers();
    papers.push(paper);
    writePapers(papers);

    notifyNewPaper(paper).catch(() => {});

    res.status(201).json(enrichPaper(paper));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

app.delete('/api/papers/:id', requireAdmin, (req, res) => {
  const papers = readPapers();
  const index = papers.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Paper not found' });

  const [removed] = papers.splice(index, 1);
  writePapers(papers);

  const pdfPath = path.join(UPLOADS_DIR, removed.pdfFilename);
  if (fs.existsSync(pdfPath)) {
    try {
      fs.unlinkSync(pdfPath);
    } catch {
      /* ignore */
    }
  }

  res.json({ success: true, id: removed.id });
});

app.post('/api/papers/:id/comments', async (req, res) => {
  const { author, review, rating } = req.body;
  if (!review?.trim()) {
    return res.status(400).json({ error: 'Review comment is required' });
  }

  const papers = readPapers();
  const index = papers.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Paper not found' });

  const comment = {
    id: uuidv4(),
    author: (author || 'Anonymous').trim(),
    review: review.trim(),
    rating: Math.min(5, Math.max(1, parseInt(rating, 10) || 0)) || null,
    createdAt: new Date().toISOString(),
    createdAtDisplay: formatPublicationDate(new Date().toISOString()),
  };

  papers[index].comments.push(comment);
  writePapers(papers);

  notifyNewReview(papers[index], comment).catch(() => {});

  res.status(201).json(comment);
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err?.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed. Set FRONTEND_URL on the API.' });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('  Free Thinkers Club API running.');
  console.log(`  API:  http://localhost:${PORT}/api/health`);
  console.log(`  CORS: ${allowedOrigins.join(', ')}`);
  if (process.env.ADMIN_PASSWORD) {
    console.log(`  Admin username: ${getConfiguredAdminUsername()}`);
  }
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  Port ${PORT} is already in use.\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
