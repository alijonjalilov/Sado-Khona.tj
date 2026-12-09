import { LuCompass, LuHouse, LuLayoutGrid, LuLibrary, LuSearch } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useUi } from '../context/UiContext';
import { Link, useLocation } from '../lib/router';

/** Bottom tab bar for phones. */
export function MobileNav() {
  const { t } = useI18n();
  const { path } = useLocation();
  const { openSearch } = useUi();
  const items = [
    { to: '/', label: t.nav.home, icon: LuHouse },
    { to: '/discover', label: t.nav.discover, icon: LuCompass },
    { to: '/catalog', label: t.nav.catalog, icon: LuLayoutGrid },
    { to: '/library', label: t.nav.library, icon: LuLibrary },
  ];
  const cls = 'flex flex-1 flex-col items-center gap-1 pt-2 pb-1 text-[0.66rem] leading-none';
  return (
    <nav data-bottom-ui aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-40 border-t border-cream/10 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <div className="flex">
        {items.slice(0, 2).map((i) => (
          <Link key={i.to} to={i.to} aria-current={path === i.to ? 'page' : undefined} className={`${cls} ${path === i.to ? 'text-cream' : 'text-cream/50'}`}>
            <i.icon size={20} />
            <span className="max-w-full truncate px-1">{i.label}</span>
          </Link>
        ))}
        <button type="button" onClick={openSearch} className={`${cls} text-cream/50`}>
          <LuSearch size={20} />
          <span>{t.nav.search}</span>
        </button>
        {items.slice(2).map((i) => (
          <Link key={i.to} to={i.to} aria-current={path === i.to ? 'page' : undefined} className={`${cls} ${path === i.to ? 'text-cream' : 'text-cream/50'}`}>
            <i.icon size={20} />
            <span className="max-w-full truncate px-1">{i.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
