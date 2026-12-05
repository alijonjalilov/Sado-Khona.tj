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

const server = spawn(process.execPath, ['index.mjs'], {
  cwd: path.dirname(new URL(import.meta.url).pathname),
  env: {
    ...process.env, PORT: String(PORT), DATA_DIR: dataDir, ADMIN_LOGIN: 'admin', ADMIN_PASSWORD: 'Very-Secret-Pass-1',
    SESSION_SECRET: 'test-secret-0123456789-abcdefghij', ALLOWED_ORIGINS: ORIGIN,
    R2_ENDPOINT: `http://127.0.0.1:${R2_PORT}`, R2_ACCESS_KEY_ID: 'a'.repeat(32), R2_SECRET_ACCESS_KEY: 'b'.repeat(64),
    R2_BUCKET: 'sado-khona', R2_PUBLIC_URL: 'https://pub-test.r2.dev',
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

let last;
for (let i = 0; i < 10; i++) last = await login('admin', 'guess' + i);
ok('rate limit after repeated wrong passwords → 429', last.status === 429);

server.kill();
fakeR2.close();
await fs.rm(dataDir, { recursive: true, force: true });
console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
