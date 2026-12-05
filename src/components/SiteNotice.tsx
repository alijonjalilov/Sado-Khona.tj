import { useEffect } from 'react';
import { LuLock } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { isAdminViewing, site, siteMessage } from '../data/site';
import { Link } from '../lib/router';
import { Logo } from './Header';
import { LanguageSwitcher } from './LanguageSwitcher';

/** Full-screen page shown to visitors while the site is closed. */
export function ClosedScreen() {
  const { lang } = useI18n();
  const m = siteMessage(lang);
  return (
    <div className="flex min-h-[100dvh] flex-col bg-ink px-6 py-8">
      <div className="flex items-center justify-between">
        <Logo />
        <LanguageSwitcher />
      </div>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-16">
        <svg viewBox="0 0 120 150" className="mb-10 h-28 w-[90px] text-red-soft" aria-hidden="true">
          <path d="M8 146 V70 C8 42 34 26 60 6 C86 26 112 42 112 70 V146" fill="none" stroke="currentColor" strokeWidth="2.5" />
          {[38, 50, 62, 74, 86].map((x, i) => (
            <line key={x} x1={x} x2={x} y1={104 - [8, 18, 26, 14, 6][i]} y2={104 + [8, 18, 26, 14, 6][i]} stroke="#F0EDE6" strokeWidth="3" strokeLinecap="round" className="animate-pulse" style={{ animationDelay: `${i * 160}ms` }} />
          ))}
        </svg>
        <h1 className="font-serif text-[clamp(2.6rem,7vw,4.8rem)] leading-[1.02]">{m.title}</h1>
        {m.text && <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-cream/70">{m.text}</p>}
      </main>
      <footer className="text-[0.8rem] text-cream/35">
        <Link to="/admin" className="hover:text-cream/70">© SADO-KHONA</Link>
      </footer>
    </div>
  );
}

/** Thin strip above the header: tells visitors listening is off, and reminds the admin the site is not fully open. */
export function SiteBanner() {
  const { lang } = useI18n();
  const s = site();
  const on = s.mode !== 'open';
  // The header is fixed: move it (and the page) down by the strip's height while the strip is shown.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--banner-h', on ? '36px' : '0px');
    document.body.style.paddingTop = on ? '36px' : '';
    return () => {
      root.style.setProperty('--banner-h', '0px');
      document.body.style.paddingTop = '';
    };
  }, [on]);
  if (!on) return null;
  const m = siteMessage(lang);
  if (isAdminViewing()) {
    return (
      <div className="fixed inset-x-0 top-0 z-[60] flex h-9 items-center justify-center gap-2 overflow-hidden bg-red px-4 text-center text-[0.78rem] text-paper">
        <LuLock size={14} className="shrink-0" />
        <span className="truncate">
          {s.mode === 'closed' ? 'Сайт закрыт для посетителей' : 'Прослушивание закрыто для посетителей'} («{m.title}»). Вы видите сайт как администратор.{' '}
          <Link to="/admin/site" className="underline underline-offset-2">Открыть</Link>
        </span>
      </div>
    );
  }
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[60] flex h-9 items-center justify-center overflow-hidden bg-red px-4 text-center text-[0.82rem] text-paper">
      <span className="truncate"><span className="font-medium">{m.title}.</span> {m.text}</span>
    </div>
  );
}
