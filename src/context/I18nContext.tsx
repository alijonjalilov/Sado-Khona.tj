import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { getContentVersion, subscribeContent } from '../data/store';
import type { L10n, Lang } from '../data/types';
import { DEFAULT_LANG, type Dict, dictionaries, languages } from '../locales';
import { load, save } from '../lib/storage';

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Typed dictionary for the current language: t.nav.catalog */
  t: Dict;
  /** Pick the current-language value of a content field. */
  l: (v: L10n | undefined) => string;
  contentVersion: number;
}

const Ctx = createContext<I18n | null>(null);

function initialLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.hash.split('?')[1] || '').get('lang');
  if (fromUrl && fromUrl in dictionaries) return fromUrl as Lang;
  const saved = load<Lang | null>('lang', null);
  return saved && saved in dictionaries ? saved : DEFAULT_LANG;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    save('lang', l);
  }, []);

  useEffect(() => {
    const meta = languages.find((x) => x.code === lang)!;
    document.documentElement.lang = meta.htmlLang;
    document.querySelector('meta[property="og:locale"]')?.setAttribute('content', meta.ogLocale);
  }, [lang]);

  // Content edited in the admin panel bumps this version → every consumer re-renders.
  const contentVersion = useSyncExternalStore(subscribeContent, getContentVersion);
  const value = useMemo<I18n>(
    () => ({ lang, setLang, t: { ...dictionaries[lang] }, l: (v) => (v ? v[lang] || v.tg : ''), contentVersion }),
    [lang, setLang, contentVersion],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n outside I18nProvider');
  return c;
}
