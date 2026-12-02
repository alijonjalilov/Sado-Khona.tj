import { LIBRARY_TABS, Library, type LibraryTab } from '../components/Library';
import { useI18n } from '../context/I18nContext';
import { useMeta } from '../hooks/useMeta';
import { useLocation } from '../lib/router';

export default function LibraryPage() {
  const { t } = useI18n();
  const { query } = useLocation();
  useMeta(t.meta.library.title, t.meta.library.description);
  const raw = query.get('tab') as LibraryTab | null;
  const tab: LibraryTab = raw && LIBRARY_TABS.includes(raw) ? raw : 'continue';
  return (
    <div className="wrap pt-28 sm:pt-32">
      <header className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.library.title}</h1>
        <p className="lede max-w-lg text-cream/70">{t.library.intro}</p>
      </header>
      <Library tab={tab} />
      <p className="mt-16 max-w-xl text-[0.8rem] text-cream/40">{t.library.storage}</p>
    </div>
  );
}
