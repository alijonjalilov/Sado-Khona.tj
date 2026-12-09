// Self-test: starts the API with test settings and a fake R2, then checks every endpoint.
// Run: node test.mjs
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const PORT = 18080;
const R2_PORT = 18081;
const ORIGIN = 'https://alijonjalilov.github.io';
const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sk-api-'));
let pass = 0;
let fail = 0;
const ok = (name, cond, info = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? '✓' : '✗'} ${name}${info ? '  — ' + info : ''}`);
};

// fake R2: accepts signed PUTs
const r2Puts = [];
const fakeR2 = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    r2Puts.push({ method: req.method, url: req.url, auth: req.headers.authorization || '', size: Buffer.concat(chunks).length, type: req.headers['content-type'] });
    res.writeHead(200).end();
  });
});
await new Promise((r) => fakeR2.listen(R2_PORT, r));

// fake Telegram Bot API: getMe / deleteWebhook / getUpdates (serves queued updates) / sendMessage (records)
const TG_PORT = R2_PORT + 1;
const tgQueue = [];
const tgSent = [];
let tgUpdateId = 1;
const fakeTg = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', async () => {
    const method = req.url.split('/').pop();
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
    const reply = (result) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: true, result }));
    if (method === 'getMe') return reply({ username: 'sadokhona_test_bot' });
    if (method === 'deleteWebhook') return reply(true);
    if (method === 'sendMessage') return tgSent.push(body), reply({});
    if (method === 'getUpdates') {
      for (let i = 0; i < 20 && !tgQueue.length; i++) await new Promise((r) => setTimeout(r, 50));
      return reply(tgQueue.splice(0).map((m) => ({ update_id: tgUpdateId++, message: m })));
    }
    reply({});
  });
});
await new Promise((r) => fakeTg.listen(TG_PORT, r));
const tgSay = (text, from = { id: 777, first_name: 'Алиҷон', last_name: 'Ҷалилов', username: 'alijon' }) =>
  tgQueue.push({ text, from, chat: { id: from.id, type: 'private' } });

const server = spawn(process.execPath, ['index.mjs'], {
  cwd: path.dirname(new URL(import.meta.url).pathname),
  env: {
    ...process.env, PORT: String(PORT), DATA_DIR: dataDir, ADMIN_LOGIN: 'admin', ADMIN_PASSWORD: 'Very-Secret-Pass-1',
    SESSION_SECRET: 'test-secret-0123456789-abcdefghij', ALLOWED_ORIGINS: ORIGIN,
    R2_ENDPOINT: `http://127.0.0.1:${R2_PORT}`, R2_ACCESS_KEY_ID: 'a'.repeat(32), R2_SECRET_ACCESS_KEY: 'b'.repeat(64),
    R2_BUCKET: 'sado-khona', R2_PUBLIC_URL: 'https://pub-test.r2.dev',
    TELEGRAM_BOT_TOKEN: '123:test', TELEGRAM_API_BASE: `http://127.0.0.1:${TG_PORT}`, SITE_URL: 'https://example.test/site/',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((r) => setTimeout(r, 600));
const base = `http://127.0.0.1:${PORT}`;
const j = (r) => r.json().catch(() => null);

let r = await fetch(`${base}/health`);
ok('health', r.status === 200);

r = await fetch(`${base}/api/content`, { headers: { Origin: ORIGIN } });
ok('content empty → 204', r.status === 204);
ok('CORS for site origin', r.headers.get('access-control-allow-origin') === ORIGIN);
r = await fetch(`${base}/api/content`, { headers: { Origin: 'https://evil.example' } });
ok('no CORS for other origins', r.headers.get('access-control-allow-origin') === null);
r = await fetch(`${base}/api/content`, { method: 'OPTIONS', headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'PUT' } });
ok('preflight', r.status === 204 && (r.headers.get('access-control-allow-methods') || '').includes('PUT'));

const login = (login, password) => fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login, password }) });
r = await login('admin', 'wrong');
ok('wrong password → 401', r.status === 401);
r = await login('admin', 'Very-Secret-Pass-1');
const { token } = (await j(r)) || {};
ok('correct password → token', r.status === 200 && typeof token === 'string');

const content = { version: 1, works: [{ id: 'x', title: { tg: 'Китоб', ru: 'Книга', en: 'Book' } }], authors: [], collections: [], home: {}, texts: {}, updatedAt: 1 };
r = await fetch(`${base}/api/content`, { method: 'PUT', body: JSON.stringify(content) });
ok('save without login → 401', r.status === 401);
r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: 'Bearer forged.token' }, body: JSON.stringify(content) });
ok('forged token → 401', r.status === 401);
r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: '{"nope":1}' });
ok('bad shape → 422', r.status === 422);
r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(content) });
ok('save with token → 204', r.status === 204);
r = await fetch(`${base}/api/content`);
const back = await j(r);
ok('content read back', back?.works?.[0]?.title?.tg === 'Китоб');
r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, updatedAt: 2 }) });
const files = await fs.readdir(dataDir);
ok('backup kept on second save', files.some((f) => f.startsWith('content.backup-')));

r = await fetch(`${base}/api/upload?name=Боби 1.mp3`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: Buffer.alloc(3000, 7) });
const up = await j(r);
ok('upload → R2 url', r.status === 200 && up?.url?.startsWith('https://pub-test.r2.dev/uploads/'), up?.url);
ok('R2 got a signed PUT', r2Puts.length === 1 && r2Puts[0].method === 'PUT' && r2Puts[0].auth.startsWith('AWS4-HMAC-SHA256') && r2Puts[0].size === 3000 && r2Puts[0].type === 'audio/mpeg');
r = await fetch(`${base}/api/upload?name=virus.exe`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: 'x' });
ok('unsupported type → 415', r.status === 415);
r = await fetch(`${base}/api/upload?name=a.mp3`, { method: 'POST', body: 'x' });
ok('upload without login → 401', r.status === 401);

/* ── listener accounts and payment claims ── */
const post = (p, body, tok, method = 'POST') => fetch(`${base}${p}`, { method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: body && JSON.stringify(body) });
r = await post('/api/user/register', { phone: '93 123 45 67', password: '123', firstName: 'Алиҷон', lastName: 'Ҷалилов' });
ok('register: short password → 422', r.status === 422);
r = await post('/api/user/register', { phone: '93 123 45 67', password: 'secret-1', firstName: 'Алиҷон', lastName: '' });
ok('register: name required → 422', r.status === 422);
r = await post('/api/user/register', { phone: '+992 93 123 45 67', password: 'secret-1', firstName: '  Алиҷон ', lastName: 'Ҷалилов' });
let reg = await j(r);
ok('register → token, phone normalised', r.status === 200 && reg?.user?.phone === '992931234567' && reg.user.firstName === 'Алиҷон');
const utok = reg?.token;
r = await post('/api/user/register', { phone: '931234567', password: 'other-pass', firstName: 'A', lastName: 'B' });
ok('same phone again → 409', r.status === 409);
const stored = JSON.parse(await fs.readFile(path.join(dataDir, 'users.json'), 'utf8'));
ok('password not stored in plain text', !JSON.stringify(stored).includes('secret-1') && stored.users[0].password.startsWith('scrypt$'));
r = await post('/api/user/login', { phone: '931234567', password: 'wrong-pass' });
ok('user login wrong password → 401', r.status === 401);
r = await post('/api/user/login', { phone: '931234567', password: 'secret-1' });
ok('user login → token', r.status === 200 && (await j(r))?.token);
r = await fetch(`${base}/api/user/me`, { headers: { Authorization: `Bearer ${utok}` } });
const me = await j(r);
ok('me → profile without password', r.status === 200 && me?.user?.lastName === 'Ҷалилов' && !('password' in me.user));
r = await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${utok}` }, body: JSON.stringify(content) });
ok('listener token cannot save content → 401', r.status === 401);
r = await fetch(`${base}/api/admin/users`, { headers: { Authorization: `Bearer ${utok}` } });
ok('listener token cannot use admin API → 401', r.status === 401);
r = await post('/api/user/payments', { planId: 'm1' }, utok);
ok('pay while payments are off → 409', r.status === 409);
await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, home: { pay: { enabled: true, bookEnabled: false, bundleEnabled: false, plans: [{ id: 'm1', days: 30, price: 30 }] } } }) });
r = await post('/api/user/payments', { planId: 'm1', amount: 1 }, utok);
let pays = (await j(r))?.payments;
ok('claim "I have paid" → pending, price from server, comment = name', r.status === 200 && pays?.[0]?.status === 'pending' && pays[0].amount === 30 && pays[0].comment === 'Алиҷон Ҷалилов');
r = await post('/api/user/payments', { planId: 'm1' }, utok);
ok('second pending claim → 409', r.status === 409);
r = await fetch(`${base}/api/admin/payments`, { headers: { Authorization: `Bearer ${token}` } });
const ap = (await j(r))?.payments;
ok('admin sees claim with user', ap?.[0]?.user?.phone === '992931234567');
r = await post(`/api/admin/payments/${ap[0].id}`, { action: 'confirm' }, token);
const until = (await j(r))?.payment?.user?.accessUntil;
ok('admin confirms → access ~30 days', r.status === 200 && Math.abs(until - (Date.now() + 30 * 86400000)) < 60000);
r = await post(`/api/admin/payments/${ap[0].id}`, { action: 'confirm' }, token);
ok('confirm twice → 409', r.status === 409);
r = await post(`/api/admin/users/${reg.user.id}`, { grantDays: 7 }, token);
ok('admin grants 7 more days', (await j(r))?.user?.accessUntil > until + 6 * 86400000);
r = await post(`/api/admin/users/${reg.user.id}`, { password: 'new-pass-2' }, token);
r = await post('/api/user/login', { phone: '931234567', password: 'new-pass-2' });
ok('admin password reset works', r.status === 200);
r = await post('/api/user/payments', { planId: 'm1' }, utok);
pays = (await j(r))?.payments;
r = await post(`/api/user/payments/${pays[0].id}`, null, utok, 'DELETE');
ok('user cancels own pending claim', (await j(r))?.payments?.[0]?.status === 'cancelled');

// one book
r = await post('/api/user/payments', { planId: 'book', workId: 'kiyomat' }, utok);
ok('book purchase while switched off → 409', r.status === 409);
await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, home: { pay: { enabled: true, bookEnabled: true, bookPrice: 15, bookDays: 0, plans: [{ id: 'm1', days: 30, price: 30 }] } } }) });
r = await post('/api/user/payments', { planId: 'book', workId: '../etc' }, utok);
ok('bad book id → 409', r.status === 409);
r = await post('/api/user/payments', { planId: 'book', workId: 'kiyomat' }, utok);
pays = (await j(r))?.payments;
ok('book claim → price from settings', pays?.[0]?.amount === 15 && pays[0].workId === 'kiyomat');
r = await post(`/api/admin/payments/${pays[0].id}`, { action: 'confirm' }, token);
const bu = (await j(r))?.payment?.user;
ok('confirm book → only that book, forever', bu?.books?.kiyomat > Date.UTC(2099, 0, 1) && Object.keys(bu.books).length === 1);

// one programme episode (a guest) has its own price
await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, home: { pay: { enabled: true, bookEnabled: true, bookPrice: 25, episodePrice: 15, plans: [] } } }) });
r = await post('/api/user/payments', { planId: 'book', workId: 'press-klub/press-klub-2021-09-13-0135' }, utok);
pays = (await j(r))?.payments;
ok('episode claim → episode price', pays?.[0]?.amount === 15 && pays[0].days === 30);
r = await post(`/api/admin/payments/${pays[0].id}`, { action: 'confirm' }, token);
ok('confirm episode → that key opened', ((await j(r))?.payment?.user?.books?.['press-klub/press-klub-2021-09-13-0135'] ?? 0) > Date.now());

// a set of titles
await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, home: { pay: { enabled: true, bundleEnabled: true, bundleSize: 3, bundlePrice: 300, bundleDays: 50, plans: [] } } }) });
r = await post('/api/user/payments', { planId: 'bundle', workIds: ['a', 'b', 'c', 'd'] }, utok);
ok('bundle over the limit → 409', r.status === 409);
r = await post('/api/user/payments', { planId: 'bundle', workIds: ['a', 'b', 'b'] }, utok);
pays = (await j(r))?.payments;
ok('bundle claim → fixed price, duplicates removed', pays?.[0]?.amount === 300 && pays[0].workIds.length === 2);
r = await post(`/api/admin/payments/${pays[0].id}`, { action: 'confirm' }, token);
const bb = (await j(r))?.payment?.user?.books;
ok('confirm bundle → each title for 50 days', Math.abs(bb?.a - (Date.now() + 50 * 86400000)) < 60000 && bb?.b === bb?.a);

// promo codes
await fetch(`${base}/api/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...content, home: { pay: { enabled: true, bookEnabled: true, bookPrice: 25, bookDays: 30, plans: [] } } }) });
r = await post('/api/admin/promos', { code: 'half50', kind: 'discount', percent: 50, scope: 'all', maxUses: 2 }, utok);
ok('listener cannot create promo → 401', r.status === 401);
r = await post('/api/admin/promos', { code: 'half50', kind: 'discount', percent: 50, scope: 'all', maxUses: 2 }, token);
ok('admin creates discount promo (code upper-cased)', (await j(r))?.promo?.code === 'HALF50');
r = await post('/api/admin/promos', { code: 'GIFT', kind: 'free', scope: 'qiyomat', maxUses: 1 }, token);
ok('admin creates free promo for one book', r.status === 200);
r = await post('/api/user/promo', { code: 'half50', planId: 'book', workId: 'molkhona' }, utok);
let pr = await j(r);
ok('promo preview: 50% of 25 = 12.5', pr?.price === 12.5 && pr.original === 25);
r = await post('/api/user/promo', { code: 'GIFT', planId: 'book', workId: 'molkhona' }, utok);
ok('free promo for another book → not for this', (await j(r))?.error === 'promo-not-for-this');
r = await post('/api/user/promo', { code: 'NOPE', planId: 'book', workId: 'molkhona' }, utok);
ok('unknown promo → invalid', (await j(r))?.error === 'promo-invalid');
r = await post('/api/user/payments', { planId: 'book', workId: 'qiyomat', promo: 'gift' }, utok);
let pp = await j(r);
ok('free promo → opened at once, amount 0', pp?.payments?.[0]?.status === 'confirmed' && pp.payments[0].amount === 0 && pp.user.books.qiyomat > Date.now());
r = await post('/api/user/promo', { code: 'GIFT', planId: 'book', workId: 'qiyomat' }, utok);
ok('same promo twice → used', (await j(r))?.error === 'promo-used');
r = await post('/api/user/payments', { planId: 'book', workId: 'molkhona', promo: 'HALF50' }, utok);
pp = await j(r);
ok('discount claim → pending at 12.5', pp?.payments?.[0]?.status === 'pending' && pp.payments[0].amount === 12.5 && pp.payments[0].promo === 'HALF50');
r = await post(`/api/user/payments/${pp.payments[0].id}`, null, utok, 'DELETE');
r = await fetch(`${base}/api/admin/promos`, { headers: { Authorization: `Bearer ${token}` } });
ok('cancelled claim gives the promo use back', (await j(r))?.promos?.find((x) => x.code === 'HALF50')?.uses.length === 0);
r = await post('/api/admin/promos/HALF50', { active: false }, token);
r = await post('/api/user/promo', { code: 'HALF50', planId: 'book', workId: 'molkhona' }, utok);
ok('switched-off promo → invalid', (await j(r))?.error === 'promo-invalid');

// Telegram sign-in
r = await fetch(`${base}/api/tg/config`);
ok('telegram config: on, bot name from getMe', (await j(r))?.bot === 'sadokhona_test_bot');
r = await fetch(`${base}/api/tg/start`, { method: 'POST' });
const tgs = await j(r);
ok('tg start → t.me deep link', tgs?.url === `https://t.me/sadokhona_test_bot?start=${tgs?.nonce}`);
r = await fetch(`${base}/api/tg/status?nonce=${tgs.nonce}`);
ok('tg status before Start → waiting', (await j(r))?.status === 'waiting');
tgSay(`/start ${tgs.nonce}`);
let tgDone = null;
for (let i = 0; i < 40 && !tgDone; i++) {
  await new Promise((res) => setTimeout(res, 100));
  const d = await j(await fetch(`${base}/api/tg/status?nonce=${tgs.nonce}`));
  if (d?.status === 'done') tgDone = d;
}
ok('tg Start → signed in, account made from Telegram name', tgDone?.token && tgDone.user.firstName === 'Алиҷон' && tgDone.user.telegram?.username === 'alijon');
ok('bot replied with a link back to the site', tgSent.some((m) => m.chat_id === 777 && JSON.stringify(m).includes('https://example.test/site/#/profile')));
r = await fetch(`${base}/api/tg/status?nonce=${tgs.nonce}`);
ok('nonce works once', r.status === 410);
r = await fetch(`${base}/api/user/me`, { headers: { Authorization: `Bearer ${tgDone.token}` } });
ok('telegram token works for the profile', (await j(r))?.user?.id === tgDone.user.id);
const s2 = await j(await fetch(`${base}/api/tg/start`, { method: 'POST' }));
tgSay(`/start ${s2.nonce}`);
let again = null;
for (let i = 0; i < 40 && !again; i++) {
  await new Promise((res) => setTimeout(res, 100));
  const d = await j(await fetch(`${base}/api/tg/status?nonce=${s2.nonce}`));
  if (d?.status === 'done') again = d;
}
ok('second Telegram sign-in → same account', again?.user?.id === tgDone.user.id);
r = await post('/api/user/login', { phone: '', password: '' });
ok('telegram account cannot be entered by empty phone/password', r.status === 401);

let last;
for (let i = 0; i < 10; i++) last = await login('admin', 'guess' + i);
ok('rate limit after repeated wrong passwords → 429', last.status === 429);

server.kill();
fakeR2.close();
fakeTg.close();
await fs.rm(dataDir, { recursive: true, force: true });
console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
