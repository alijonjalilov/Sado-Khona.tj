import { useI18n } from '../context/I18nContext';
import type { Collection as CollectionT } from '../data/types';
import { workById } from '../data/works';
import { Link } from '../lib/router';
import { Cover } from './Cover';

/** Collection card: three covers fanned inside one frame, title and description. */
export function CollectionCard({ collection, light, large }: { collection: CollectionT; light?: boolean; large?: boolean }) {
  const { t, l } = useI18n();
  const items = collection.workIds.map(workById).filter(Boolean).slice(0, 3);
  return (
    <Link to={`/collections/${collection.id}`} className="group block">
      <div className={`relative overflow-hidden ${large ? 'aspect-[4/3]' : 'aspect-[5/4]'} ${light ? 'bg-ink/[0.04]' : 'bg-graphite'}`}>
        <div className="absolute left-[8%] top-[10%] w-[36%] -rotate-6 transition-transform duration-700 group-hover:-rotate-9 group-hover:-translate-x-2">
          {items[2] && <Cover uid={`col-${collection.id}-3`} spec={items[2].cover} bare label="" />}
        </div>
        <div className="absolute right-[8%] top-[10%] w-[36%] rotate-6 transition-transform duration-700 group-hover:rotate-9 group-hover:translate-x-2">
          {items[1] && <Cover uid={`col-${collection.id}-2`} spec={items[1].cover} bare label="" />}
        </div>
        <div className="absolute left-1/2 top-[6%] w-[40%] -translate-x-1/2 shadow-2xl transition-transform duration-700 group-hover:-translate-y-1">
          <Cover uid={`col-${collection.id}-1`} spec={collection.cover} bare label={l(collection.title)} />
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-[1.35rem] leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{l(collection.title)}</h3>
        <span className="shrink-0 text-sm tabular-nums opacity-50">
          {collection.workIds.length} {t.collections.items}
        </span>
      </div>
      <p className={`mt-1 text-sm ${light ? 'text-ink/60' : 'text-cream/60'}`}>{l(collection.description)}</p>
    </Link>
  );
}
