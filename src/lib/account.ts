/*
 * Listener account: phone + password on the Railway server; access is granted when the admin
 * confirms a bank-transfer claim. Plain module + subscribe(), used through useAccount().
 */
import { useSyncExternalStore } from 'react';
import { readSession } from '../admin/api';
import { API_URL } from '../config';
import { isPaidPart, itemKey } from '../data/pay';
import type { Work } from '../data/types';
import { load, save } from './storage';

export interface AccountUser {
  id: string;
  phone: string;
  firstName: string;
  lastName: string;
  accessUntil: number;
  /** Set for accounts made through Telegram (they have no phone number). */
  telegram?: { username: string };
  /** Titles bought one by one: work id → open until (ms). */
  books?: Record<string, number>;
}
export interface PaymentClaim {
  id: string;
  planId: string;
  workId?: string;
  workIds?: string[];
  days: number;
  amount: number;
  comment: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  createdAt: number;
  decidedAt?: number;
}
export interface Purchase {
  workId: string;
  at: number;
  days: number;
  amount: number;
  bundle: boolean;
}
export interface AccountState {
  token: string | null;
  user: AccountUser | null;
  payments: PaymentClaim[];
  purchases: Purchase[];
}

const KEY = 'account';
const saved = load<Partial<AccountState>>(KEY, {});
let state: AccountState = { token: saved.token ?? null, user: saved.user ?? null, payments: saved.payments ?? [], purchases: saved.purchases ?? [] };
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  save(KEY, { token: state.token, user: state.user, payments: state.payments, purchases: state.purchases });
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useAccount = () => useSyncExternalStore(subscribe, () => state);
export const accountState = () => state;

export const ACCOUNTS_AVAILABLE = !!API_URL;

export class AccountError extends Error {}

async function call(path: string, init: RequestInit = {}) {
  let r: Response;
  try {
    r = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}), ...(init.headers || {}) },
    });
  } catch {
    throw new AccountError('network');
  }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && state.token && !path.endsWith('/login')) set({ token: null, user: null, payments: [], purchases: [] });
  if (!r.ok) throw new AccountError(data?.error || 'server');
  return data;
}

export async function register(phone: string, password: string, firstName: string, lastName: string) {
  const d = await call('/api/user/register', { method: 'POST', body: JSON.stringify({ phone, password, firstName, lastName }) });
  set({ token: d.token, user: d.user, payments: [], purchases: [] });
}
export async function login(phone: string, password: string) {
  const d = await call('/api/user/login', { method: 'POST', body: JSON.stringify({ phone, password }) });
  set({ token: d.token, user: d.user });
  await refresh();
}
export function logout() {
  set({ token: null, user: null, payments: [], purchases: [] });
}
/** Reload the profile (access date, claims); refreshes the 6-month token when it gets old. */
export async function refresh() {
  if (!state.token || !API_URL) return;
  try {
    const d = await call('/api/user/me');
    set({ user: d.user, payments: d.payments || [], purchases: d.purchases || [], ...(d.token ? { token: d.token } : {}) });
  } catch {
    /* offline: keep what we have */
  }
}
export interface PromoPreview {
  code: string;
  kind: 'free' | 'discount';
  percent: number;
  price: number;
  original: number;
}
/** Ask the server what a promo code does for this purchase (it never trusts the browser's price). */
export async function previewPromo(code: string, planId: string, workId?: string, workIds?: string[]): Promise<PromoPreview> {
  return call('/api/user/promo', { method: 'POST', body: JSON.stringify({ code, planId, workId, workIds }) });
}
export async function claimPayment(planId: string, workId?: string, workIds?: string[], promo?: string) {
  const d = await call('/api/user/payments', { method: 'POST', body: JSON.stringify({ planId, workId, workIds, promo }) });
  set({ payments: d.payments || [], ...(d.user ? { user: d.user } : {}) });
  if (d.payments?.[0]?.status === 'confirmed') await refresh(); // free by promo code: purchases list changed
}
export async function cancelClaim(id: string) {
  const d = await call(`/api/user/payments/${id}`, { method: 'DELETE' });
  set({ payments: d.payments || [] });
}

/** Subscription to everything. */
export const hasAccess = () => !!state.user && state.user.accessUntil > Date.now();
/** This title is open: subscription, or bought on its own. */
export const ownsWork = (id: string) => hasAccess() || (state.user?.books?.[id] ?? 0) > Date.now();
/** A book or one programme episode (see itemKey) is open. */
export const ownsItem = (key: string) => ownsWork(key);

/** Last time the listener bought this title (even if access has ended since). */
export const lastPurchase = (id: string) => state.purchases.find((p) => p.workId === id);
/** Open until (ms) for a title bought on its own or in a set; 0 if never. */
export const openUntil = (id: string) => state.user?.books?.[id] ?? 0;

/** This part needs a subscription the listener does not have (the admin, logged in, hears everything). */
export function chapterLocked(work: Work, index: number) {
  return isPaidPart(work, index) && !ownsItem(itemKey(work, index)) && !readSession();
}

/** Player hook: called when a locked part is requested; set by the app shell. */
let lockedHandler: (work: Work, index: number) => void = () => {};
export const onLocked = (fn: typeof lockedHandler) => {
  lockedHandler = fn;
};
export const requestLocked = (work: Work, index: number) => lockedHandler(work, index);

/** Favourites and playlists are for signed-in listeners. Returns true when the action may go ahead. */
export function requireAccount(onBlocked: () => void): boolean {
  if (!ACCOUNTS_AVAILABLE || state.user) return true;
  onBlocked();
  return false;
}

/* ── sign-in with Telegram: the bot confirms, the site polls (see server/index.mjs) ── */
let tgConfig: Promise<{ enabled: boolean; bot: string }> | null = null;
export function telegramConfig() {
  if (!API_URL) return Promise.resolve({ enabled: false, bot: '' });
  tgConfig ??= fetch(`${API_URL}/api/tg/config`).then((r) => r.json()).catch(() => ({ enabled: false, bot: '' }));
  return tgConfig;
}
export async function startTelegram(): Promise<{ nonce: string; url: string }> {
  return call('/api/tg/start', { method: 'POST' });
}
/** One check: 'waiting' | 'done' (signed in) | 'expired'. */
export async function checkTelegram(nonce: string): Promise<'waiting' | 'done' | 'expired'> {
  try {
    const d = await call(`/api/tg/status?nonce=${encodeURIComponent(nonce)}`);
    if (d.status === 'done') {
      set({ token: d.token, user: d.user, payments: [], purchases: [] });
      await refresh();
      return 'done';
    }
    return 'waiting';
  } catch (e) {
    return e instanceof AccountError && (e.message === 'expired' || e.message === 'not-found') ? 'expired' : 'waiting';
  }
}
