import { useI18n } from '../context/I18nContext';
import type { CategoryTile } from '../data/collections';
import type { Dict } from '../locales';
import { Link } from '../lib/router';
import { Cover } from './Cover';

/** Category tile: a narrow arch window plus the name and number of titles. */
export function CategoryCard({ tile }: { tile: CategoryTile }) {
  const { t } = useI18n();
  const label = t.categories[tile.labelKey as keyof Dict['categories']];
  return (
    <Link to={tile.to} className="group flex items-center gap-4 border-t border-current/15 py-4 transition-colors hover:border-current/60">
      <div className="w-12 shrink-0 overflow-hidden sm:w-14">
        <Cover uid={`cat-${tile.id}`} spec={tile.cover} bare label={label} className="transition-transform duration-500 group-hover:scale-110" />
      </div>
      <span className="font-serif text-[1.3rem] leading-tight sm:text-[1.5rem]">{label}</span>
      <span className="ml-auto text-sm tabular-nums opacity-50 transition-opacity group-hover:opacity-100">{tile.count}</span>
    </Link>
  );
}
