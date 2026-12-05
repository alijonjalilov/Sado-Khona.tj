/*
 * Admin API. Two implementations behind one interface:
 *  - Demo (API_URL empty): login is checked in the browser with demo credentials. NOT secure — preview only.
 *  - Railway (API_URL set): the server checks the password and returns a token.
 *
 * Expected Railway endpoints:
 *   POST /api/auth/login   { login, password }        → { token, expiresAt }
 *   GET  /api/content                                  → ContentState (public)
 *   PUT  /api/content      Authorization: Bearer token → 204
 *   POST /api/upload?name= Authorization: Bearer token, raw file body → { url }
 */
import { API_URL, IS_DEMO } from '../config';

export const DEMO_LOGIN = 'admin';
export const DEMO_PASSWORD = 'sado2026';
const KEY = 'sado-khona:admin-session';
const SESSION_MS = 4 * 60 * 60 * 1000;

export interface Session {
  login: string;
  token: string;
  expiresAt: number;
}

export function readSession(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null') as Session | null;
    return s && s.expiresAt > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export async function login(loginName: string, password: string): Promise<Session> {
  let s: Session;
  if (IS_DEMO) {
    await new Promise((r) => setTimeout(r, 350));
    if (loginName.trim() !== DEMO_LOGIN || password !== DEMO_PASSWORD) throw new Error('bad-credentials');
    s = { login: DEMO_LOGIN, token: 'demo', expiresAt: Date.now() + SESSION_MS };
  } else {
    const r = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: loginName.trim(), password }),
    });
    if (r.status === 401) throw new Error('bad-credentials');
    if (r.status === 429) throw new Error('too-many-attempts');
    if (r.status === 503) throw new Error('not-configured');
    if (!r.ok) throw new Error('server');
    const data = (await r.json()) as { token: string; expiresAt?: number };
    s = { login: loginName.trim(), token: data.token, expiresAt: data.expiresAt ?? Date.now() + SESSION_MS };
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  return s;
}

/** Upload an audio file or image. Demo: a temporary in-browser link that lasts until the page reloads. */
export async function uploadFile(file: File, token: string): Promise<string> {
  if (IS_DEMO) return URL.createObjectURL(file);
  const r = await fetch(`${API_URL}/api/upload?name=${encodeURIComponent(file.name)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!r.ok) throw new Error('upload');
  return ((await r.json()) as { url: string }).url;
}
