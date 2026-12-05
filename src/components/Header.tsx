import { useEffect, useState } from 'react';
import { LuLibrary, LuLogIn, LuMenu, LuSearch, LuUser, LuX } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useUi } from '../context/UiContext';
import { Link, useLocation } from '../lib/router';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="SADO-KHONA">
      <svg viewBox="0 0 24 30" className="h-7 w-[22px] text-red-soft transition-transform duration-500 group-hover:-translate-y-0.5" aria-hidden="true">
        <path d="M2 29 V14 C2 8 7 5 12 1 C17 5 22 8 22 14 V29" fill="none" stroke="currentColor" strokeWidth="1.8" />
        {[7, 10, 13, 16].map((x, i) => (
          <line key={x} x1={x + 0.5} x2={x + 0.5} y1={22 - [3, 6, 4, 2][i]} y2={22 + [3, 6, 4, 2][i]} stroke="#F0EDE6" strokeWidth="1.6" strokeLinecap="round" />
        ))}
      </svg>
      <span className="font-serif text-[1.15rem] tracking-[0.02em]">SADO-KHONA</span>
    </Link>
  );
}

export function Header() {
  const { t } = useI18n();
  const { openSearch } = useUi();
  const { path } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
  }, [menu]);

  const nav = [
    { to: '/catalog', label: t.nav.catalog },
    { to: '/podcasts', label: t.nav.podcasts },
    { to: '/audiobooks', label: t.nav.audiobooks },
    { to: '/lectures', label: t.nav.lectures },
    { to: '/collections', label: t.nav.collections },
  ];
  const active = (to: string) => path === to || path.startsWith(to + '/');

  return (
    <>
      <a href="#main" className="sr-only z-[90] rounded bg-cream px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        {t.nav.skip}
      </a>
      <header
        className={`fixed inset-x-0 top-[var(--banner-h,0px)] z-50 transition-[background,border-color,backdrop-filter] duration-300 ${
          scrolled || menu ? 'border-b border-cream/10 bg-ink/85 backdrop-blur-md' : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="wrap flex h-16 items-center gap-6 lg:h-[72px]">
          <Logo />
          <nav aria-label="Main" className="mx-auto hidden items-center gap-7 lg:flex">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                aria-current={active(n.to) ? 'page' : undefined}
                className={`relative py-2 text-[0.9rem] transition-opacity ${active(n.to) ? 'opacity-100' : 'opacity-65 hover:opacity-100'}`}
              >
                {n.label}
                {active(n.to) && <span className="absolute inset-x-0 -bottom-0.5 h-px bg-red-soft" />}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
            <button type="button" onClick={openSearch} aria-label={t.nav.search} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10">
              <LuSearch size={19} />
            </button>
            <LanguageSwitcher className="mx-1 hidden sm:flex" />
            <Link to="/library" aria-label={t.nav.library} title={t.nav.library} className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10 sm:inline-flex">
              <LuLibrary size={19} />
            </Link>
            <Link to="/profile" aria-label={t.nav.profile} title={t.nav.profile} className="hidden h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10 sm:inline-flex">
              <LuUser size={19} />
            </Link>
            <Link to="/admin" aria-label={t.nav.admin} title={t.nav.admin} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10">
              <LuLogIn size={19} />
            </Link>
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              aria-expanded={menu}
              aria-label={menu ? t.nav.close : t.nav.menu}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10 lg:hidden"
            >
              {menu ? <LuX size={21} /> : <LuMenu size={21} />}
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 top-16 z-40 animate-fade overflow-y-auto bg-ink lg:hidden">
          <nav aria-label="Mobile" className="wrap flex flex-col pb-40 pt-6">
            {[...nav, { to: '/discover', label: t.nav.discover }, { to: '/library', label: t.nav.library }, { to: '/profile', label: t.nav.profile }, { to: '/about', label: t.nav.about }].map((n, i) => (
              <Link
                key={n.to}
                to={n.to}
                className="animate-rise border-b border-cream/10 py-4 font-serif text-[1.7rem] leading-tight"
                style={{ animationDelay: `${i * 35}ms` }}
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-8 flex items-center justify-between">
              <span className="text-sm text-cream/50">{t.nav.language}</span>
              <LanguageSwitcher className="text-base" />
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
