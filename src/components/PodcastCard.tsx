import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import type { Work } from '../data/types';
import { formatDuration } from '../lib/format';
import { Link } from '../lib/router';
import { Cover } from './Cover';
import { PlayControl, WaveBars } from './ui';

/** Podcast row: small cover, show, host, episodes and the latest episode. */
export function PodcastCard({ work, light }: { work: Work; light?: boolean }) {
  const { t, l } = useI18n();
  const player = usePlayer();
  const playing = player.isCurrent(work.id) && player.playing;
  const last = work.chapters[work.chapters.length - 1];
  const muted = light ? 'text-ink/60' : 'text-cream/60';
  return (
    <article className={`group relative grid grid-cols-[84px_1fr_auto] items-center gap-4 border-t py-5 sm:grid-cols-[120px_1fr_auto] sm:gap-7 ${light ? 'border-ink/15' : 'border-cream/15'}`}>
      <div className="overflow-hidden">
        <Cover uid={`pod-${work.id}`} spec={work.cover} bare label={l(work.title)} className="transition-transform duration-700 group-hover:scale-[1.05]" />
      </div>
      <div className="min-w-0">
        <p className={`text-[0.78rem] ${muted}`}>
          {t.categories[work.category]} <span className="opacity-40">/</span> {t.workLang[work.language]}
        </p>
        <h3 className="mt-1 font-serif text-[1.25rem] leading-snug sm:text-[1.5rem]">
          <Link to={`/work/${work.id}`} className="after:absolute after:inset-0 after:content-[''] hover:underline hover:decoration-1 hover:underline-offset-4">
            {l(work.title)}
          </Link>
        </h3>
        <p className={`mt-1 line-clamp-2 max-w-xl text-sm ${muted}`}>{l(work.short)}</p>
        <p className={`mt-2 hidden items-center gap-2 text-[0.78rem] sm:flex ${muted}`}>
          {playing && <WaveBars className="text-red-soft" />}
          {t.podcasts.episodes}: {work.chapters.length}
          <span className="opacity-40">/</span>
          {t.podcasts.latest}: {l(last.title)}
          <span className="opacity-40">/</span>
          {formatDuration(work.sessionMin, t)}
          <span className="opacity-40">/</span>
          {l(authorById(work.authorId)?.name)}
        </p>
      </div>
      <div className="relative z-10">
        <PlayControl work={work} light={light} />
      </div>
    </article>
  );
}
