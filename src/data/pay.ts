/*
 * Paid access settings, edited in the admin panel (Панель → «Оплата») and saved with the content
 * in `home.pay`. The server reads the plan prices from the saved content, never from the browser.
 * store.ts binds the live settings here (same pattern as site.ts, to avoid import cycles).
 */
import type { Chapter, Work } from './types';
import { workById } from './works';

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
  /** Old switch, no longer used: programmes are free unless listed in paidPrograms. */
  freePodcasts?: boolean;
  /** Programmes sold by episode (one guest = one purchase); every other programme is free. */
  paidPrograms: string[];
  /** Seconds of each paid episode anyone can hear before the paywall (0 = none). */
  episodePreviewSec: number;
  /** Subscription to every title. Not offered any more (kept so older saved settings still load). */
  plans: PayPlan[];
  /** One programme episode (one guest of the Press Club, whatever its number of parts). */
  episodePrice: number;
  episodeDays: number;
  /** Buying a single title: on/off, price, and how long it stays open (0 = forever). */
  bookEnabled: boolean;
  bookPrice: number;
  bookDays: number;
  /** A set picked by the listener: up to bundleSize titles for bundlePrice, open bundleDays. */
  bundleEnabled: boolean;
  bundleSize: number;
  bundlePrice: number;
  bundleDays: number;
  /** Where to transfer: bank or wallet, number, holder's name, optional QR image URL. */
  bank: string;
  number: string;
  holder: string;
  qr: string;
}

export const DEFAULT_PAY: PaySettings = {
  enabled: false,
  freeParts: 1,
  paidPrograms: ['press-klub'],
  episodePreviewSec: 60,
  plans: [],
  episodePrice: 15,
  episodeDays: 30,
  bookEnabled: true,
  bookPrice: 25,
  bookDays: 30,
  bundleEnabled: true,
  bundleSize: 10,
  bundlePrice: 200,
  bundleDays: 30,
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
  // programmes: free unless sold by episode; then every episode is paid (with a short free preview)
  if (work.type === 'podcast') return p.paidPrograms.includes(work.id);
  return index >= Math.max(0, p.freeParts);
}

/** What one purchase opens: a whole book ("id"), or one programme episode ("id/episode-id"). */
export const itemKey = (work: Work, index: number) =>
  work.type === 'podcast' && work.chapters[index] ? `${work.id}/${work.chapters[index].id}` : work.id;

/** The book or episode behind a purchase key. */
export function itemOf(key: string): { work?: Work; chapter?: Chapter } {
  const [id, ch] = key.split('/');
  const work = workById(id);
  return { work, chapter: ch ? work?.chapters.find((c) => c.id === ch) : undefined };
}

/** Price and term of one item, by its kind. */
export const itemPrice = (key: string) => (key.includes('/') ? current.episodePrice : current.bookPrice);
export const itemDays = (key: string) => (key.includes('/') ? current.episodeDays : current.bookDays);
