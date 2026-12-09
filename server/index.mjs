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
//
// Listener accounts (phone + password; payments by bank transfer, confirmed by the admin):
//   POST /api/user/register            { phone, password, firstName, lastName } → { token, user }
//   POST /api/user/login               { phone, password } → { token, user }
//   GET  /api/user/me                  (user token) → { user, payments, token? }
//   POST /api/user/payments            (user token) { planId } or { planId: 'book', workId } → "I have paid": a claim for the admin
//   DELETE /api/user/payments/:id      (user token) cancel own pending claim
//   GET  /api/admin/payments           (admin token) → claims with user info
//   POST /api/admin/payments/:id       (admin token) { action: confirm | reject }
//   GET  /api/admin/users              (admin token) → users
//   POST /api/admin/users/:id          (admin token) { grantDays? | revoke? | password? }
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const env = process.env;
const PORT = Number(env.PORT || 8080);
const DATA_DIR = env.DATA_DIR || path.resolve('data');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const USER_SESSION_MS = 180 * 24 * 60 * 60 * 1000; // listeners stay signed in for 6 months
const DAY = 24 * 60 * 60 * 1000;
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
    res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, POST, DELETE, OPTIONS');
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

function bearer(req) {
  const h = req.headers.authorization || '';
  return verify(h.startsWith('Bearer ') ? h.slice(7) : '');
}
/** Admin token only (listener tokens carry role "user" and never pass here). */
function auth(req) {
  const p = bearer(req);
  return p && p.role !== 'user' && p.sub === env.ADMIN_LOGIN ? p : null;
}
function userAuth(req) {
  const p = bearer(req);
  return p && p.role === 'user' ? p : null;
}

/* ── login rate limit: 10 attempts / 15 min per IP ───────── */
const attempts = new Map();
function limited(ip, max = 10) {
  const now = Date.now();
  const a = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  attempts.set(ip, a);
  return a.length >= max;
}
const clientIp = (req) => (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

/* ── listener accounts: users.json on the volume ─────────── */
let usersCache = null;
let writing = Promise.resolve();
async function loadUsers() {
  if (usersCache) return usersCache;
  try {
    usersCache = JSON.parse(await fs.readFile(USERS_FILE, 'utf8'));
  } catch {
    usersCache = { users: [], payments: [] };
  }
  return usersCache;
}
/** Serialised, atomic write (with a daily backup). */
function saveUsers() {
  writing = writing.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      await fs.copyFile(USERS_FILE, path.join(DATA_DIR, `users.backup-${new Date().toISOString().slice(0, 10)}.json`));
    } catch {
      /* first write */
    }
    const tmp = `${USERS_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(usersCache));
    await fs.rename(tmp, USERS_FILE);
  });
  return writing;
}
/** Digits only; a 9-digit local number gets Tajikistan's 992. */
function normPhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  const n = d.length === 9 ? `992${d}` : d;
  return n.length >= 9 && n.length <= 15 ? n : '';
}
const cleanName = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return new Promise((resolve, reject) =>
    crypto.scrypt(String(pw), salt, 64, (e, key) => (e ? reject(e) : resolve(`scrypt$${salt}$${key.toString('hex')}`))),
  );
}
async function checkPassword(pw, stored) {
  const [, salt, hex] = String(stored).split('$');
  if (!salt || !hex) return false;
  const again = (await hashPassword(pw, salt)).split('$')[2];
  return crypto.timingSafeEqual(Buffer.from(again, 'hex'), Buffer.from(hex, 'hex'));
}
const FOREVER = Date.UTC(2100, 0, 1);
/** A book id, or a programme episode as "work-id/episode-id". */
const ITEM_ID = /^[a-z0-9-]{1,80}(\/[a-z0-9-]{1,80})?$/;
const publicUser = (u) => ({ id: u.id, phone: u.phone, firstName: u.firstName, lastName: u.lastName, accessUntil: u.accessUntil || 0, books: u.books || {}, createdAt: u.createdAt });
const userToken = (u) => sign({ sub: u.id, role: 'user', exp: Date.now() + USER_SESSION_MS });
async function readJson(req) {
  try {
    return JSON.parse((await readBody(req, 10_000)).toString() || '{}');
  } catch {
    return null;
  }
}
/** Payment settings come from the saved site content (set in the admin panel), never from the browser. */
// Same defaults as the site (src/data/pay.ts → DEFAULT_PAY), for fields saved before they existed.
const PAY_DEFAULTS = { paidPrograms: ['press-klub'], episodePrice: 15, episodeDays: 30, bookEnabled: true, bookPrice: 25, bookDays: 30, bundleEnabled: true, bundleSize: 10, bundlePrice: 200, bundleDays: 30 };
async function paySettings() {
  try {
    const pay = JSON.parse(await fs.readFile(CONTENT_FILE, 'utf8'))?.home?.pay;
    return pay ? { ...PAY_DEFAULTS, ...pay } : null;
  } catch {
    return null;
  }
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
    const ip = clientIp(req);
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
    return send(res, 200, { token: sign({ sub: env.ADMIN_LOGIN, role: 'admin', exp: expiresAt }), expiresAt });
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

  /* ── listener accounts ── */
  if (url.pathname.startsWith('/api/user/') || url.pathname.startsWith('/api/admin/')) {
    if (!env.SESSION_SECRET) return send(res, 503, { error: 'not-configured' });
    const db = await loadUsers();
    const ip = clientIp(req);

    if (url.pathname === '/api/user/register' && req.method === 'POST') {
      if (limited(`reg:${ip}`, 5)) return send(res, 429, { error: 'too-many-attempts' });
      const b = await readJson(req);
      if (!b) return send(res, 400, { error: 'bad-json' });
      const phone = normPhone(b.phone);
      const firstName = cleanName(b.firstName);
      const lastName = cleanName(b.lastName);
      if (!phone) return send(res, 422, { error: 'bad-phone' });
      if (String(b.password || '').length < 6) return send(res, 422, { error: 'short-password' });
      if (!firstName || !lastName) return send(res, 422, { error: 'name-required' });
      attempts.get(`reg:${ip}`).push(Date.now());
      if (db.users.some((u) => u.phone === phone)) return send(res, 409, { error: 'phone-taken' });
      const u = { id: crypto.randomBytes(8).toString('hex'), phone, firstName, lastName, password: await hashPassword(b.password), createdAt: Date.now(), accessUntil: 0 };
      db.users.push(u);
      await saveUsers();
      return send(res, 200, { token: userToken(u), user: publicUser(u) });
    }

    if (url.pathname === '/api/user/login' && req.method === 'POST') {
      const b = await readJson(req);
      if (!b) return send(res, 400, { error: 'bad-json' });
      const phone = normPhone(b.phone);
      const key = `user:${ip}:${phone}`;
      if (limited(key)) return send(res, 429, { error: 'too-many-attempts' });
      const u = db.users.find((x) => x.phone === phone);
      if (!u || !(await checkPassword(b.password, u.password))) {
        attempts.get(key).push(Date.now());
        return send(res, 401, { error: 'bad-credentials' });
      }
      return send(res, 200, { token: userToken(u), user: publicUser(u) });
    }

    if (url.pathname.startsWith('/api/user/')) {
      const p = userAuth(req);
      const u = p && db.users.find((x) => x.id === p.sub);
      if (!u) return send(res, 401, { error: 'unauthorized' });
      const mine = () => db.payments.filter((x) => x.userId === u.id).slice(-10).reverse();

      if (url.pathname === '/api/user/me' && req.method === 'GET') {
        if (Date.now() - (u.lastSeen || 0) > 60 * 60 * 1000) {
          u.lastSeen = Date.now(); // last visit, stored at most once an hour
          await saveUsers();
        }
        // sliding session: refresh the token once it is more than a week old
        const fresh = p.exp - Date.now() < USER_SESSION_MS - 7 * DAY ? userToken(u) : undefined;
        // every title ever bought (also expired), newest purchase first: lets the site mark "bought by you"
        const purchases = db.payments
          .filter((x) => x.userId === u.id && x.status === 'confirmed' && (x.workId || x.workIds))
          .flatMap((x) => (x.workIds || [x.workId]).map((workId) => ({ workId, at: x.decidedAt || x.createdAt, days: x.days, amount: x.amount, bundle: !!x.workIds })))
          .sort((a, b) => b.at - a.at);
        return send(res, 200, { user: publicUser(u), payments: mine(), purchases, token: fresh });
      }

      if (url.pathname === '/api/user/payments' && req.method === 'POST') {
        const b = await readJson(req);
        const pay = await paySettings();
        let plan;
        if (b?.planId === 'book') {
          // one item: a whole book ("work-id") or one programme episode ("work-id/episode-id");
          // the price comes from the settings by the kind of item, never from the browser; days 0 = forever
          const workId = String(b.workId || '');
          if (pay?.enabled && pay.bookEnabled && ITEM_ID.test(workId)) {
            const episode = workId.includes('/');
            // only programmes sold by episode can be bought by episode
            const price = episode ? ((pay.paidPrograms || []).includes(workId.split('/')[0]) ? pay.episodePrice : 0) : pay.bookPrice;
            if (price > 0) plan = { id: 'book', workId, days: Math.max(0, Number(episode ? pay.episodeDays : pay.bookDays) || 0), price };
          }
        } else if (b?.planId === 'bundle') {
          // a set of titles picked by the listener: up to bundleSize, fixed price and term
          const ids = [...new Set(Array.isArray(b.workIds) ? b.workIds.map(String) : [])];
          const size = Math.max(1, Number(pay?.bundleSize) || 0);
          if (pay?.enabled && pay.bundleEnabled && pay.bundlePrice > 0 && pay.bundleDays > 0 && ids.length >= 1 && ids.length <= size && ids.every((id) => ITEM_ID.test(id)))
            plan = { id: 'bundle', workIds: ids, days: Number(pay.bundleDays), price: pay.bundlePrice };
        } else plan = pay?.enabled && (pay.plans || []).find((x) => x.id === b?.planId && x.price > 0 && x.days > 0);
        if (!plan) return send(res, 409, { error: 'plan-unavailable' });
        if (db.payments.some((x) => x.userId === u.id && x.status === 'pending')) return send(res, 409, { error: 'already-pending' });
        db.payments.push({
          id: crypto.randomBytes(6).toString('hex'), userId: u.id, planId: plan.id, ...(plan.workId ? { workId: plan.workId } : {}), ...(plan.workIds ? { workIds: plan.workIds } : {}), days: plan.days, amount: plan.price,
          comment: `${u.firstName} ${u.lastName}`, status: 'pending', createdAt: Date.now(),
        });
        await saveUsers();
        return send(res, 200, { payments: mine() });
      }

      const m = url.pathname.match(/^\/api\/user\/payments\/([a-f0-9]+)$/);
      if (m && req.method === 'DELETE') {
        const x = db.payments.find((y) => y.id === m[1] && y.userId === u.id && y.status === 'pending');
        if (!x) return send(res, 404, { error: 'not-found' });
        x.status = 'cancelled';
        x.decidedAt = Date.now();
        await saveUsers();
        return send(res, 200, { payments: mine() });
      }
      return send(res, 404, { error: 'not-found' });
    }

    /* admin side */
    if (!auth(req)) return send(res, 401, { error: 'unauthorized' });
    const withUser = (x) => {
      const u = db.users.find((y) => y.id === x.userId);
      return { ...x, user: u ? publicUser(u) : null };
    };

    if (url.pathname === '/api/admin/payments' && req.method === 'GET')
      return send(res, 200, { payments: db.payments.slice(-300).reverse().map(withUser) });

    let m = url.pathname.match(/^\/api\/admin\/payments\/([a-f0-9]+)$/);
    if (m && req.method === 'POST') {
      const b = await readJson(req);
      const x = db.payments.find((y) => y.id === m[1]);
      if (!x || x.status !== 'pending') return send(res, 409, { error: 'not-pending' });
      const u = db.users.find((y) => y.id === x.userId);
      if (b?.action === 'confirm' && u) {
        if (x.workId || x.workIds) {
          u.books = u.books || {};
          for (const id of x.workIds || [x.workId]) u.books[id] = x.days > 0 ? Math.max(Date.now(), u.books[id] || 0) + x.days * DAY : FOREVER;
        } else u.accessUntil = Math.max(Date.now(), u.accessUntil || 0) + x.days * DAY;
        x.status = 'confirmed';
      } else if (b?.action === 'reject') x.status = 'rejected';
      else return send(res, 422, { error: 'bad-action' });
      x.decidedAt = Date.now();
      await saveUsers();
      return send(res, 200, { payment: withUser(x) });
    }

    if (url.pathname === '/api/admin/users' && req.method === 'GET')
      return send(res, 200, {
        users: db.users
          .map((u) => {
            const own = db.payments.filter((x) => x.userId === u.id);
            const paid = own.filter((x) => x.status === 'confirmed');
            return { ...publicUser(u), lastSeen: u.lastSeen || 0, paidTotal: paid.reduce((n, x) => n + (x.amount || 0), 0), paidCount: paid.length, claims: own.length };
          })
          .reverse(),
      });

    m = url.pathname.match(/^\/api\/admin\/users\/([a-f0-9]+)$/);
    if (m && req.method === 'POST') {
      const b = await readJson(req);
      const u = db.users.find((y) => y.id === m[1]);
      if (!u || !b) return send(res, 404, { error: 'not-found' });
      if (Number(b.grantDays) > 0) u.accessUntil = Math.max(Date.now(), u.accessUntil || 0) + Math.min(Number(b.grantDays), 3660) * DAY;
      if (b.revoke) u.accessUntil = 0;
      if (b.password !== undefined) {
        if (String(b.password).length < 6) return send(res, 422, { error: 'short-password' });
        u.password = await hashPassword(b.password);
      }
      await saveUsers();
      return send(res, 200, { user: publicUser(u) });
    }
    return send(res, 404, { error: 'not-found' });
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
