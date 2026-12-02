import type { Lang } from '../data/types';
import en from './en';
import ru from './ru';
import tg, { type Dict } from './tg';

/** To add a language: create locales/xx.ts typed as Dict, add it here and to `Lang` in data/types.ts. */
export const dictionaries: Record<Lang, Dict> = { tg, ru, en };

export const languages: { code: Lang; label: string; htmlLang: string; ogLocale: string }[] = [
  { code: 'tg', label: 'TJ', htmlLang: 'tg', ogLocale: 'tg_TJ' },
  { code: 'ru', label: 'RU', htmlLang: 'ru', ogLocale: 'ru_RU' },
  { code: 'en', label: 'EN', htmlLang: 'en', ogLocale: 'en_US' },
];

export const DEFAULT_LANG: Lang = 'tg';
export type { Dict };
