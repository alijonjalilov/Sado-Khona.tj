import { useI18n } from '../context/I18nContext';
import { Link } from '../lib/router';
import { Logo } from './Header';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SoundLine } from './ui';

export function Footer() {
  const { t } = useI18n();
  const cols = [
    {
      title: t.footer.explore,
      links: [
        ['/catalog', t.nav.catalog], ['/audiobooks', t.nav.audiobooks], ['/podcasts', t.nav.podcasts],
        ['/lectures', t.nav.lecturesFull], ['/collections', t.nav.collections],
      ],
    },
    {
      title: t.footer.project,
      links: [['/discover', t.nav.discover], ['/library', t.nav.library], ['/search', t.nav.search], ['/about', t.nav.about]],
    },
  ];
  return (
    <footer className="relative mt-24 border-t border-cream/10 pb-40 pt-16 md:pb-32">
      <div className="wrap">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm font-serif text-[1.35rem] leading-snug">{t.brand.tagline}</p>
            <p className="mt-3 max-w-sm text-sm text-cream/55">{t.footer.about}</p>
            <LanguageSwitcher className="mt-6 text-sm" />
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h2 className="text-sm text-cream/45">{c.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([to, label]) => (
                  <li key={to}>
                    <Link to={to} className="text-[0.95rem] text-cream/80 transition-colors hover:text-cream">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <SoundLine className="mt-16 h-10 w-full text-cream/15" bars={140} seed={5} />
        <div className="mt-6 flex flex-col gap-2 text-[0.8rem] text-cream/45 sm:flex-row sm:justify-between">
          <p>{t.footer.rights}</p>
          <p>{t.footer.demo}</p>
        </div>
      </div>
    </footer>
  );
}
