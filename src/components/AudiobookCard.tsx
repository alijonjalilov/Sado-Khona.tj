import { useI18n } from '../context/I18nContext';
import { authorById } from '../data/authors';
import type { Work } from '../data/types';
import { Link } from '../lib/router';
import { PurchasedBadge } from './PurchasedBadge';
import { Cover } from './Cover';
import { FavoriteButton, PlayControl, WorkFacts } from './ui';

/** Large editorial card: cover beside a short description and the opening quote. */
export function AudiobookCard({ work, light, reverse }: { work: Work; light?: boolean; reverse?: boolean }) {
  const { l } = useI18n();
  const author = authorById(work.authorId);
  return (
    <article className={`group grid grid-cols-1 items-end gap-6 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-10 ${reverse ? 'sm:[&>*:first-child]:order-2' : ''}`}>
      <Link to={`/work/${work.id}`} className="relative block overflow-hidden" aria-label={l(work.title)}>
        <PurchasedBadge work={work} />
        <Cover
          uid={`book-${work.id}`}
          spec={work.cover}
          title={work.coverTitle}
          subtitle={l(author?.name)}
          className="transition-transform duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.03]"
        />
      </Link>
      <div className="pb-1">
        <WorkFacts work={work} light={light} />
        <h3 className="mt-3 font-serif text-[1.9rem] leading-[1.08] sm:text-[2.3rem]">
          <Link to={`/work/${work.id}`} className="hover:underline hover:decoration-1 hover:underline-offset-[6px]">
            {l(work.title)}
          </Link>
        </h3>
        <p className={`mt-2 text-[0.95rem] ${light ? 'text-ink/65' : 'text-cream/65'}`}>{l(author?.name)}</p>
        <p className="mt-5 max-w-md font-serif text-[1.05rem] leading-relaxed opacity-85">{l(work.short)}</p>
        {work.quote && (
          <blockquote className={`mt-5 max-w-md border-l-2 pl-4 font-serif text-[0.98rem] italic ${light ? 'border-red text-ink/70' : 'border-red-soft text-cream/70'}`}>
            {l(work.quote)}
          </blockquote>
        )}
        <div className="mt-6 flex items-center gap-3">
          <PlayControl work={work} light={light} />
          <FavoriteButton work={work} light={light} />
        </div>
      </div>
    </article>
  );
}
