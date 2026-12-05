/**
 * server/server.js
 * Zero-dependency Node.js 22 HTTP server for the Nellys Tech website & /admin/ Website Manager.
 * Serves static files from the repository root, stores inquiries & applications in SQLite,
 * and syncs Jobs, Projects, Team, and Testimonials to data/*.json.
 */
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

const {
  db,
  hashPassword,
  verifyPassword,
  signSessionId,
  verifySignedSession,
  newId,
  hasAnyAdmin,
  pruneExpiredSessions
} = require('./db');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_JSON_DIR = path.join(ROOT_DIR, 'data');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8000);
const COOKIE_NAME = 'nellys_sid';
const SESSION_DAYS = 7;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const BLOCKED_PREFIXES = ['/server/', '/api/', '/.git/', '/.pages.yml', '/.htaccess', '/_headers', '/_redirects', '/.gitignore'];
const CMS_FILES = {
  jobs: path.join(DATA_JSON_DIR, 'jobs.json'),
  projects: path.join(DATA_JSON_DIR, 'projects.json'),
  team: path.join(DATA_JSON_DIR, 'team.json'),
  testimonials: path.join(DATA_JSON_DIR, 'testimonials.json'),
  divisions: path.join(DATA_JSON_DIR, 'divisions.json')
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const rateBuckets = new Map();

function isRateLimited(ip, bucket, maxHits = 20, windowMs = 60_000) {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const key = `${bucket}:${ip}`;
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > maxHits;
}

function setSecurityHeaders(res, cacheControl) {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (cacheControl) res.setHeader('Cache-Control', cacheControl);
}

function sendJson(res, status, payload, extraHeaders = {}) {
  setSecurityHeaders(res, 'no-store');
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(payload));
}

function ok(res, data, status = 200, extraHeaders = {}) {
  return sendJson(res, status, { ok: true, data }, extraHeaders);
}

function fail(res, status, code, message) {
  return sendJson(res, status, { ok: false, error: { code, message } });
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  raw.split(';').forEach(part => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!k) return;
    try { out[k] = decodeURIComponent(v); } catch (_) { }
  });
  return out;
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413, code: 'PAYLOAD_TOO_LARGE' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(Object.assign(new Error('JSON body must be an object'), { status: 400, code: 'BAD_REQUEST' }));
        }
        resolve(parsed);
      } catch (_) {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400, code: 'BAD_REQUEST' }));
      }
    });
    req.on('error', err => reject(err));
  });
}

function getAuthContext(req) {
  const cookies = parseCookies(req);
  const sid = verifySignedSession(cookies[COOKIE_NAME]);
  if (!sid) return null;
  const row = db.prepare(`
    SELECT s.id AS sid, u.id, u.email, u.name, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ? AND s.expires_at > datetime('now') AND u.is_active = 1
  `).get(sid);
  if (!row) return null;
  return { user: { id: row.id, email: row.email, name: row.name, role: row.role }, sid: row.sid };
}

function isHttpsRequest(req) {
  return Boolean(req.socket.encrypted);
}

function verifySameOrigin(req) {
  const secFetch = (req.headers['sec-fetch-site'] || '').toLowerCase();
  if (secFetch && secFetch !== 'same-origin' && secFetch !== 'none') return false;
  const origin = req.headers.origin;
  if (origin) {
    try {
      const u = new URL(origin);
      const host = (req.headers.host || '').toLowerCase();
      if (host && u.host.toLowerCase() !== host && u.hostname.toLowerCase() !== host) return false;
    } catch (_) {
      return false;
    }
  }
  return true;
}

function createSessionCookie(req, userId) {
  pruneExpiredSessions();
  const sid = crypto.randomBytes(24).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString().replace('T', ' ').slice(0, 19);
  db.prepare(`INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)`).run(sid, userId, expires);
  const secure = isHttpsRequest(req) ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(signSessionId(sid))}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}

function clearSessionCookie(req) {
  const secure = isHttpsRequest(req) ? '; Secure' : '';
  return `${COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

function readCmsArray(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return [];
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

function writeCmsArray(filePath, items) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();
  const ip = req.socket.remoteAddress || '127.0.0.1';

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !verifySameOrigin(req)) {
    return fail(res, 403, 'FORBIDDEN', 'Cross-origin request blocked.');
  }

  if (pathname === '/api/v1/health' && method === 'GET') {
    return ok(res, { status: 'ok', hasAdmin: hasAnyAdmin() });
  }

  // One-time initial admin setup (permanently locked once an admin exists)
  if (pathname === '/api/v1/auth/setup' && method === 'POST') {
    if (isRateLimited(ip, 'setup', 10, 60_000)) return fail(res, 429, 'RATE_LIMITED', 'Too many requests.');
    if (hasAnyAdmin()) return fail(res, 403, 'FORBIDDEN', 'Admin account already exists. Please sign in.');
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const password = String(body.password || '');
    if (!name || !EMAIL_RE.test(email) || password.length < 8) {
      return fail(res, 422, 'VALIDATION_ERROR', 'Full name, valid email, and password (8+ chars) are required.');
    }
    const userId = newId('USR');
    db.prepare(`INSERT INTO users (id, email, name, role, password_hash) VALUES (?, ?, ?, 'admin', ?)`).run(
      userId, email, name, hashPassword(password)
    );
    return ok(res, { user: { id: userId, email, name, role: 'admin' } }, 201, { 'Set-Cookie': createSessionCookie(req, userId) });
  }

  if (pathname === '/api/v1/auth/login' && method === 'POST') {
    if (isRateLimited(ip, 'login', 15, 60_000)) return fail(res, 429, 'RATE_LIMITED', 'Too many login attempts. Try again shortly.');
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) return fail(res, 422, 'VALIDATION_ERROR', 'Email and password are required.');

    const user = db.prepare(`SELECT * FROM users WHERE lower(email) = ? AND is_active = 1`).get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    return ok(res, { user: { id: user.id, email: user.email, name: user.name, role: user.role } }, 200, {
      'Set-Cookie': createSessionCookie(req, user.id)
    });
  }

  if (pathname === '/api/v1/auth/logout' && method === 'POST') {
    const ctx = getAuthContext(req);
    if (ctx && ctx.sid) db.prepare(`DELETE FROM sessions WHERE id = ?`).run(ctx.sid);
    return ok(res, { loggedOut: true }, 200, { 'Set-Cookie': clearSessionCookie(req) });
  }

  if (pathname === '/api/v1/auth/me' && method === 'GET') {
    const ctx = getAuthContext(req);
    if (!ctx) return fail(res, 401, 'UNAUTHENTICATED', 'Authentication required.');
    return ok(res, { user: ctx.user });
  }

  // Public: Website Inquiries
  if (pathname === '/api/v1/inquiries' && method === 'POST') {
    if (isRateLimited(ip, 'inquiry', 10, 60_000)) return fail(res, 429, 'RATE_LIMITED', 'Too many requests.');
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 180);
    const requirements = String(body.requirements || '').trim().slice(0, 4000);
    if (!name || !EMAIL_RE.test(email) || !requirements) {
      return fail(res, 422, 'VALIDATION_ERROR', 'Name, valid email, and project requirements are required.');
    }
    const id = newId('INQ');
    db.prepare(`INSERT INTO inquiries (id, name, email, phone, service, requirements, source_page) VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      id, name, email, String(body.phone || '').trim().slice(0, 40), String(body.service || '').trim().slice(0, 120),
      requirements, String(body.sourcePage || '/').slice(0, 120)
    );
    return ok(res, { id, status: 'new' }, 201);
  }

  // Public: Career Applications
  if (pathname === '/api/v1/careers/apply' && method === 'POST') {
    if (isRateLimited(ip, 'apply', 10, 60_000)) return fail(res, 429, 'RATE_LIMITED', 'Too many requests.');
    const body = await readJsonBody(req);
    const role = String(body.role || '').trim().slice(0, 160);
    const name = String(body.name || '').trim().slice(0, 120);
    const phone = String(body.phone || '').trim().slice(0, 40);
    const email = String(body.email || '').trim().slice(0, 180);
    const portfolioUrl = String(body.portfolioUrl || '').trim().slice(0, 500);
    if (!role || !name || !phone || !EMAIL_RE.test(email)) {
      return fail(res, 422, 'VALIDATION_ERROR', 'Role, name, phone, and valid email are required.');
    }
    if (portfolioUrl && !/^https?:\/\//i.test(portfolioUrl)) {
      return fail(res, 422, 'VALIDATION_ERROR', 'Portfolio URL must start with http:// or https://.');
    }
    const id = newId('APP');
    db.prepare(`INSERT INTO career_applications (id, role, name, phone, email, experience, portfolio_url, cover_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      id, role, name, phone, email, String(body.experience || '').trim().slice(0, 80), portfolioUrl, String(body.coverNote || '').trim().slice(0, 4000)
    );
    return ok(res, { id, status: 'new' }, 201);
  }

  // ── ADMIN ROUTES (/api/v1/admin/*) ─────────────────────────
  if (pathname.startsWith('/api/v1/admin/')) {
    const ctx = getAuthContext(req);
    if (!ctx) return fail(res, 401, 'UNAUTHENTICATED', 'Admin sign-in required.');
    if (ctx.user.role !== 'admin' && ctx.user.role !== 'staff') {
      return fail(res, 403, 'FORBIDDEN', 'Admin or staff role required.');
    }

    if (pathname.startsWith('/api/v1/admin/cms/')) {
      const type = pathname.slice('/api/v1/admin/cms/'.length);
      if (!Object.hasOwn(CMS_FILES, type)) return fail(res, 404, 'NOT_FOUND', 'Unknown CMS collection.');
      const filePath = CMS_FILES[type];
      if (method === 'GET') return ok(res, readCmsArray(filePath));
      if (method === 'PUT') {
        const body = await readJsonBody(req);
        if (!Array.isArray(body.items) || !body.items.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
          return fail(res, 422, 'VALIDATION_ERROR', 'Expected { items: [ ...objects ] }.');
        }
        writeCmsArray(filePath, body.items);
        return ok(res, body.items);
      }
    }

    if (pathname === '/api/v1/admin/inquiries') {
      if (method === 'GET') return ok(res, db.prepare(`SELECT * FROM inquiries ORDER BY created_at DESC`).all());
      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const id = String(body.id || '').trim();
        const status = ['new', 'contacted', 'closed'].includes(body.status) ? body.status : null;
        if (!id || !status) return fail(res, 422, 'VALIDATION_ERROR', 'Valid inquiry id and status required.');
        const info = db.prepare(`UPDATE inquiries SET status = ? WHERE id = ?`).run(status, id);
        if (!info.changes) return fail(res, 404, 'NOT_FOUND', 'Inquiry not found.');
        return ok(res, { id, status });
      }
    }

    if (pathname === '/api/v1/admin/applications') {
      if (method === 'GET') return ok(res, db.prepare(`SELECT * FROM career_applications ORDER BY created_at DESC`).all());
      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const id = String(body.id || '').trim();
        const status = ['new', 'shortlisted', 'interviewing', 'rejected'].includes(body.status) ? body.status : null;
        if (!id || !status) return fail(res, 422, 'VALIDATION_ERROR', 'Valid application id and status required.');
        const info = db.prepare(`UPDATE career_applications SET status = ? WHERE id = ?`).run(status, id);
        if (!info.changes) return fail(res, 404, 'NOT_FOUND', 'Application not found.');
        return ok(res, { id, status });
      }
    }
  }

  return fail(res, 404, 'NOT_FOUND', `No API route matches ${method} ${pathname}`);
}

function send404(res) {
  const notFound = path.join(ROOT_DIR, '404.html');
  setSecurityHeaders(res, 'no-store');
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  if (!fs.existsSync(notFound)) return res.end('404 Not Found');
  const stream = fs.createReadStream(notFound);
  stream.on('error', () => res.end('404 Not Found'));
  stream.pipe(res);
}

function serveStatic(req, res, parsedUrl) {
  let reqPath;
  try {
    reqPath = decodeURIComponent(parsedUrl.pathname);
  } catch (_) {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  // Legacy /pages/*.html 301 redirects
  const legacyMatch = reqPath.match(/^\/pages\/([a-z-]+)\.html$/i);
  if (legacyMatch) {
    const key = legacyMatch[1].toLowerCase();
    const map = { leadership: 'team', about: 'about-us' };
    const slug = map[key] || key;
    res.writeHead(301, { Location: `/${slug}/` });
    return res.end();
  }

  if (reqPath.endsWith('/')) reqPath += 'index.html';
  const filePath = path.resolve(ROOT_DIR, '.' + reqPath);

  // Verify resolved path stays inside ROOT_DIR and never exposes blocked internal paths
  if (filePath !== ROOT_DIR && !filePath.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  const relPath = '/' + path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
  if (BLOCKED_PREFIXES.some(p => relPath === p.slice(0, -1) || relPath.startsWith(p))) {
    return send404(res);
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    res.writeHead(301, { Location: `${parsedUrl.pathname}/` });
    return res.end();
  }

  if (!fs.existsSync(filePath)) return send404(res);

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const cache = relPath.startsWith('/data/') ? 'no-cache' : 'public, max-age=300';
  setSecurityHeaders(res, cache);
  res.writeHead(200, { 'Content-Type': mime });
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  stream.pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (parsedUrl.pathname.startsWith('/api/')) {
      return await handleApi(req, res, parsedUrl);
    }
    return serveStatic(req, res, parsedUrl);
  } catch (err) {
    const status = err.status || 500;
    const code = err.code || 'INTERNAL_ERROR';
    console.error('[server]', err);
    return fail(res, status, code, status === 500 ? 'Internal Server Error' : (err.message || 'Request failed'));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Nellys Tech local server running at http://${HOST}:${PORT}`);
  console.log(`Website Manager (Admin): http://${HOST}:${PORT}/admin/`);
});
