/*
 * Paid access settings, edited in the admin panel (Панель → «Оплата») and saved with the content
 * in `home.pay`. The server reads the plan prices from the saved content, never from the browser.
 * store.ts binds the live settings here (same pattern as site.ts, to avoid import cycles).
 */
import type { Work } from './types';

export interface PayPlan {
  id: string;
  days: number;
  /** Price in somoni. */
  price: number;
}

export interface PaySettings {
  /** Paid access is on. While off, everything is free and the account page shows no plans. */
  enabled: boolean;
  /** Parts of each title anyone can play without a subscription. */
  freeParts: number;
  /** Programmes (podcasts) stay free. */
  freePodcasts: boolean;
  plans: PayPlan[];
  /** Where to transfer: bank or wallet, number, holder's name, optional QR image URL. */
  bank: string;
  number: string;
  holder: string;
  qr: string;
}

export const DEFAULT_PAY: PaySettings = {
  enabled: false,
  freeParts: 1,
  freePodcasts: true,
  plans: [{ id: 'm1', days: 30, price: 30 }],
  bank: 'Алиф',
  number: '',
  holder: '',
  qr: '',
};

let current: PaySettings = DEFAULT_PAY;
export function bindPay(p: Partial<PaySettings> | undefined) {
  current = { ...DEFAULT_PAY, ...(p ?? {}) };
}
export const pay = () => current;

/** Is this part behind the paywall (before checking whether the listener has access)? */
export function isPaidPart(work: Work, index: number): boolean {
  const p = current;
  if (!p.enabled) return false;
  if (p.freePodcasts && work.type === 'podcast') return false;
  return index >= Math.max(0, p.freeParts);
}
