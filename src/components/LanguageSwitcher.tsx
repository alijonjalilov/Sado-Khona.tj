import { type ReactNode, useEffect, useRef, useState } from 'react';
import { LuCheck, LuGlobe } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { languages } from '../locales';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className={`flex items-center text-[0.78rem] font-medium ${className}`}>
      {languages.map((x, i) => (
        <span key={x.code} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="px-1.5 opacity-30">|</span>}
          <button
            type="button"
            onClick={() => setLang(x.code)}
            aria-pressed={lang === x.code}
            lang={x.code}
            title={x.code === 'tg' ? 'Тоҷикӣ' : x.code === 'ru' ? 'Русский' : 'English'}
            className={`rounded px-1 py-1 tracking-wide transition-opacity ${lang === x.code ? 'opacity-100 underline decoration-red-soft decoration-2 underline-offset-[6px]' : 'opacity-50 hover:opacity-100'}`}
          >
            {x.label}
          </button>
        </span>
      ))}
    </div>
  );
}

/** Header version: a globe button that opens the three languages. */
export function LanguageMenu({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className={`relative ${className}`}>
      <IconTip label={t.nav.language} hidden={open}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={t.nav.language}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10"
        >
          <LuGlobe size={19} />
        </button>
      </IconTip>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-cream/15 bg-graphite py-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          {languages.map((x) => (
            <button
              key={x.code}
              type="button"
              role="menuitemradio"
              aria-checked={lang === x.code}
              lang={x.code}
              onClick={() => {
                setLang(x.code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-[0.9rem] hover:bg-cream/10 ${lang === x.code ? 'text-cream' : 'text-cream/70'}`}
            >
              {NAMES[x.code]}
              {lang === x.code && <LuCheck size={15} className="text-red-soft" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const NAMES: Record<string, string> = { tg: 'Тоҷикӣ', ru: 'Русский', en: 'English' };

/** A small label under an icon button, shown on hover and keyboard focus. */
export function IconTip({ label, children, hidden }: { label: string; children: ReactNode; hidden?: boolean }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      {!hidden && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-full z-50 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-cream px-2 py-1 text-[0.72rem] font-medium text-ink opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100"
        >
          {label}
        </span>
      )}
    </span>
  );
}
