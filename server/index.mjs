// SADO-KHONA API server for Railway. Node 20+, no dependencies.
//
// Environment variables (set them in Railway → service → Variables):
//   ADMIN_LOGIN          admin login (e.g. admin)
//   ADMIN_PASSWORD       admin password — only here, never in the site code
//   SESSION_SECRET       long random string used to sign login tokens
//   ALLOWED_ORIGINS      comma-separated site addresses, e.g. https://alijonjalilov.github.io
//   DATA_DIR             folder for saved content; point it at a Railway Volume (e.g. /data)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
//                        Cloudflare R2, for uploads from the admin panel
//   PORT                 set by Railway automatically
//
// Endpoints:
//   GET  /health                       → { ok: true }
//   POST /api/auth/login               { login, password } → { token, expiresAt }
//   GET  /api/content                  → saved site content (204 if nothing saved yet)
//   PUT  /api/content                  (Bearer token) body = content JSON → 204
//   POST /api/upload?name=file.mp3     (Bearer token) body = raw file → { url }
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const env = process.env;
const PORT = Number(env.PORT || 8080);
const DATA_DIR = env.DATA_DIR || path.resolve('data');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const SESSION_MS = 4 * 60 * 60 * 1000;
const MAX_CONTENT = 20 * 1024 * 1024; // 20 MB of JSON
const MAX_UPLOAD = 500 * 1024 * 1024; // 500 MB per file
const ORIGINS = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
const R2_ENDPOINT = env.R2_ENDPOINT || (env.R2_ACCOUNT_ID ? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : '');

function requireEnv() {
  const missing = ['ADMIN_LOGIN', 'ADMIN_PASSWORD', 'SESSION_SECRET'].filter((k) => !env[k]);
  if (missing.length) console.warn(`⚠ Missing variables: ${missing.join(', ')} — admin login is disabled until they are set.`);
  if (env.SESSION_SECRET && env.SESSION_SECRET.length < 24) console.warn('⚠ SESSION_SECRET is short; use at least 24 random characters.');
  if (!ORIGINS.length) console.warn('⚠ ALLOWED_ORIGINS is empty — browsers on other sites cannot call this API.');
}

/* ── helpers ──────────────────────────────────────────────── */
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const same = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const b64u = (buf) => Buffer.from(buf).toString('base64url');

function sign(payload) {
  const body = b64u(JSON.stringify(payload));
  const mac = b64u(crypto.createHmac('sha256', env.SESSION_SECRET).update(body).digest());
  return `${body}.${mac}`;
}
function verify(token) {
  if (!token || !env.SESSION_SECRET) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expect = b64u(crypto.createHmac('sha256', env.SESSION_SECRET).update(body).digest());
  if (mac.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}

function cors(req, res) {
  const origin = (req.headers.origin || '').replace(/\/$/, '');
  if (origin && ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');
  }
}

function send(res, status, data) {
  if (data === undefined) return res.writeHead(status).end();
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function auth(req) {
  const h = req.headers.authorization || '';
  return verify(h.startsWith('Bearer ') ? h.slice(7) : '');
}

/* ── login rate limit: 10 attempts / 15 min per IP ───────── */
const attempts = new Map();
function limited(ip) {
  const now = Date.now();
  const a = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  attempts.set(ip, a);
  return a.length >= 10;
}

/* ── R2 (S3 Signature V4) ────────────────────────────────── */
const hmac = (k, m) => crypto.createHmac('sha256', k).update(m).digest();
async function r2Put(key, body, contentType) {
  const url = new URL(`${R2_ENDPOINT}/${env.R2_BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const day = amzDate.slice(0, 8);
  const hash = crypto.createHash('sha256').update(body).digest('hex');
  const headers = { host: url.host, 'content-type': contentType, 'x-amz-content-sha256': hash, 'x-amz-date': amzDate };
  const signed = Object.keys(headers).sort().join(';');
  const canonical = ['PUT', url.pathname, '', Object.keys(headers).sort().map((k) => `${k}:${headers[k]}\n`).join(''), signed, hash].join('\n');
  const scope = `${day}/auto/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, crypto.createHash('sha256').update(canonical).digest('hex')].join('\n');
  const kSig = hmac(hmac(hmac(hmac(`AWS4${env.R2_SECRET_ACCESS_KEY}`, day), 'auto'), 's3'), 'aws4_request');
  const sig = crypto.createHmac('sha256', kSig).update(toSign).digest('hex');
  const r = await fetch(url, {
    method: 'PUT',
    headers: { ...headers, 'cache-control': 'public, max-age=31536000, immutable', authorization: `AWS4-HMAC-SHA256 Credential=${env.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${signed}, Signature=${sig}` },
    body,
  });
  if (!r.ok) throw new Error(`R2 ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

const TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/* ── routes ──────────────────────────────────────────────── */
async function handle(req, res) {
  cors(req, res);
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') return send(res, 204);

  if (url.pathname === '/health' || url.pathname === '/') return send(res, 200, { ok: true, service: 'sado-khona-api' });

  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    if (!env.ADMIN_LOGIN || !env.ADMIN_PASSWORD || !env.SESSION_SECRET) return send(res, 503, { error: 'not-configured' });
    if (limited(ip)) return send(res, 429, { error: 'too-many-attempts' });
    let body;
    try {
      body = JSON.parse((await readBody(req, 10_000)).toString() || '{}');
    } catch {
      return send(res, 400, { error: 'bad-json' });
    }
    const ok = same(String(body.login || '').trim(), env.ADMIN_LOGIN) & same(String(body.password || ''), env.ADMIN_PASSWORD);
    if (!ok) {
      attempts.get(ip).push(Date.now());
      return send(res, 401, { error: 'bad-credentials' });
    }
    const expiresAt = Date.now() + SESSION_MS;
    return send(res, 200, { token: sign({ sub: env.ADMIN_LOGIN, exp: expiresAt }), expiresAt });
  }

  if (url.pathname === '/api/content' && req.method === 'GET') {
    try {
      const data = await fs.readFile(CONTENT_FILE);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      return res.end(data);
    } catch {
      return send(res, 204);
    }
  }

  if (url.pathname === '/api/content' && req.method === 'PUT') {
    if (!auth(req)) return send(res, 401, { error: 'unauthorized' });
    const raw = await readBody(req, MAX_CONTENT);
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return send(res, 400, { error: 'bad-json' });
    }
    if (data?.version !== 1 || !Array.isArray(data.works) || !Array.isArray(data.authors)) return send(res, 422, { error: 'bad-shape' });
    await fs.mkdir(DATA_DIR, { recursive: true });
    // keep the previous version as a backup, then write atomically
    try {
      await fs.copyFile(CONTENT_FILE, path.join(DATA_DIR, `content.backup-${new Date().toISOString().slice(0, 10)}.json`));
    } catch {
      /* first save */
    }
    const tmp = `${CONTENT_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data));
    await fs.rename(tmp, CONTENT_FILE);
    return send(res, 204);
  }

  if (url.pathname === '/api/upload' && req.method === 'POST') {
    if (!auth(req)) return send(res, 401, { error: 'unauthorized' });
    if (!R2_ENDPOINT || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY || !env.R2_BUCKET || !env.R2_PUBLIC_URL)
      return send(res, 503, { error: 'r2-not-configured' });
    const name = String(url.searchParams.get('name') || 'file');
    const ext = (name.split('.').pop() || '').toLowerCase();
    if (!TYPES[ext]) return send(res, 415, { error: 'unsupported-type' });
    const body = await readBody(req, MAX_UPLOAD);
    if (!body.length) return send(res, 400, { error: 'empty' });
    const base = name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
    const key = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomBytes(4).toString('hex')}-${base}.${ext}`;
    await r2Put(key, body, TYPES[ext]);
    return send(res, 200, { url: `${env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}` });
  }

  return send(res, 404, { error: 'not-found' });
}

requireEnv();
http
  .createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) send(res, e.status || 500, { error: e.status === 413 ? 'too-large' : 'server-error' });
    });
  })
  .listen(PORT, () => console.log(`SADO-KHONA API on :${PORT}`));
