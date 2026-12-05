/*
 * Site access mode, set in the admin panel (Панель → «Доступ к сайту»).
 *  - open       — the site works as usual
 *  - listening  — the catalogue is visible, but listening is switched off; visitors see a message
 *  - closed     — visitors see only a full-screen message
 * The administrator (logged in in this browser tab) always sees the site as usual, with a notice.
 * The settings live in `home.site` (saved with the rest of the content); store.ts binds them here.
 */
import { readSession } from '../admin/api';
import type { L10n, Lang } from './types';

export type SiteMode = 'open' | 'listening' | 'closed';
export type SitePreset = 'work' | 'processing' | 'editing' | 'update' | 'custom';

export interface SiteSettings {
  mode: SiteMode;
  preset: SitePreset;
  /** Used when preset = custom. */
  title: L10n;
  text: L10n;
}

export const DEFAULT_SITE: SiteSettings = {
  mode: 'open',
  preset: 'work',
  title: { tg: '', ru: '', en: '' },
  text: { tg: '', ru: '', en: '' },
};

export const PRESETS: Record<Exclude<SitePreset, 'custom'>, { title: L10n; text: L10n }> = {
  work: {
    title: { tg: 'Сайт дар ҳоли кор аст', ru: 'Сайт в работе', en: 'Work in progress' },
    text: { tg: 'Мо САДОХОНА-ро такмил медиҳем. Ба зудӣ бармегардем.', ru: 'Мы улучшаем SADO-KHONA. Скоро вернёмся.', en: 'We are improving SADO-KHONA. Back soon.' },
  },
  processing: {
    title: { tg: 'Китобҳо дар коркард', ru: 'Книги в обработке', en: 'Books are being processed' },
    text: { tg: 'Сабтҳоро омода мекунем — ба зудӣ онҳоро шунидан мумкин мешавад.', ru: 'Мы готовим записи — скоро их снова можно будет слушать.', en: 'We are preparing the recordings — listening will be back soon.' },
  },
  editing: {
    title: { tg: 'Дар ҳоли таҳрир', ru: 'Идёт редактирование', en: 'Editing in progress' },
    text: { tg: 'Феҳристро таҳрир мекунем. Лутфан каме дертар баргардед.', ru: 'Мы редактируем каталог. Загляните, пожалуйста, чуть позже.', en: 'We are editing the catalogue. Please check back a little later.' },
  },
  update: {
    title: { tg: 'Навсозӣ', ru: 'Обновление', en: 'Updating' },
    text: { tg: 'Сайт навсозӣ мешавад. Ба зудӣ бармегардем.', ru: 'Сайт обновляется. Скоро вернёмся.', en: 'The site is being updated. Back soon.' },
  },
};

let current: SiteSettings = DEFAULT_SITE;
export function bindSite(s: SiteSettings | undefined) {
  current = { ...DEFAULT_SITE, ...(s ?? {}) };
}
export const site = () => current;

/** The administrator is logged in in this tab: show the site as usual. */
export const isAdminViewing = () => !!readSession();

/** Listening is off for this visitor (mode listening or closed, and not the admin). */
export const listeningClosed = () => current.mode !== 'open' && !isAdminViewing();
export const siteClosed = () => current.mode === 'closed' && !isAdminViewing();

/** Title and text of the visitor message, with the preset texts as fallback. */
export function siteMessage(lang: Lang, s: SiteSettings = current): { title: string; text: string } {
  const base = PRESETS[s.preset === 'custom' ? 'work' : s.preset];
  if (s.preset !== 'custom') return { title: base.title[lang], text: base.text[lang] };
  return {
    title: s.title[lang] || s.title.tg || s.title.ru || base.title[lang],
    text: s.text[lang] || s.text.tg || s.text.ru || '',
  };
}
