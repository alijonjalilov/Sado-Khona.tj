import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import type { Work } from '../data/types';
import { isPlayable } from '../data/works';
import { Link } from '../lib/router';
import { PurchasedBadge } from './PurchasedBadge';
import { Cover } from './Cover';
import { PlayControl, WaveBars, WorkFacts } from './ui';

/** Standard catalogue card: cover, type, title, author, length, play. */
export function AudioCard({ work, light, priority }: { work: Work; light?: boolean; priority?: boolean }) {
  const { l } = useI18n();
  const player = usePlayer();
  const playing = player.isCurrent(work.id) && player.playing;
  const author = authorById(work.authorId);
  return (
    <article className="group relative flex flex-col" data-work={work.id}>
      <Link to={`/work/${work.id}`} className="block" aria-label={l(work.title)}>
        <div className="relative overflow-hidden">
          <PurchasedBadge work={work} />
          <Cover
            uid={`card-${work.id}${priority ? '-p' : ''}`}
            spec={work.cover}
            title={work.coverTitle}
            subtitle={l(author?.name)}
            className="transition-transform duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.035]"
          />
        </div>
      </Link>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <WorkFacts work={work} light={light} />
          <h3 className="mt-1.5 font-serif text-[1.15rem] leading-snug">
            <Link to={`/work/${work.id}`} className="after:absolute after:inset-0 after:content-[''] hover:underline hover:decoration-1 hover:underline-offset-4">
              {l(work.title)}
            </Link>
          </h3>
          <p className={`mt-1 flex items-center gap-2 text-sm ${light ? 'text-ink/65' : 'text-cream/65'}`}>
            {playing && <WaveBars className={light ? 'text-red' : 'text-red-soft'} />}
            {l(author?.name)}
          </p>
          {!isPlayable(work) && (
            <div className="mt-2.5">
              <PlayControl work={work} size="sm" light={light} />
            </div>
          )}
        </div>
        {isPlayable(work) && (
          <div className="relative z-10 pt-1">
            <PlayControl work={work} size="sm" light={light} />
          </div>
        )}
      </div>
    </article>
  );
}
