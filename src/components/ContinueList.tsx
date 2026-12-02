import { LuPlay } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { type Position, useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import type { Work } from '../data/types';
import { workById } from '../data/works';
import { formatTime } from '../lib/format';
import { Link } from '../lib/router';
import { Cover } from './Cover';

export function inProgress(positions: Record<string, Position>): { work: Work; pos: Position }[] {
  return Object.entries(positions)
    .filter(([, p]) => !p.finished)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([id, pos]) => ({ work: workById(id)!, pos }))
    .filter((x) => x.work);
}

export function progressOf(work: Work, pos: Position) {
  const part = pos.duration ? pos.time / pos.duration : 0;
  return Math.min(1, (pos.chapterIndex + part) / work.chapters.length);
}

/** "Continue listening" rows with progress bars. */
export function ContinueList({ limit }: { limit?: number }) {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const player = usePlayer();
  const items = inProgress(lib.positions).slice(0, limit);
  return (
    <ul className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
      {items.map(({ work, pos }) => (
        <li key={work.id} className="group relative flex items-center gap-4 border-t border-current/15 py-4">
          <div className="w-14 shrink-0">
            <Cover uid={`cont-${work.id}`} spec={work.cover} bare label="" />
          </div>
          <div className="min-w-0 flex-1">
            <Link to={`/work/${work.id}`} className="block truncate font-serif text-[1.15rem] hover:underline hover:underline-offset-4">
              {l(work.title)}
            </Link>
            <p className="truncate text-[0.78rem] opacity-60">
              {l(authorById(work.authorId)?.name)} <span className="opacity-40">/</span> {l(work.chapters[pos.chapterIndex]?.title)} <span className="opacity-40">/</span>{' '}
              <span className="tabular-nums">{formatTime(pos.time)}</span>
            </p>
            <div className="mt-2.5 h-[3px] w-full bg-current/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressOf(work, pos) * 100)}>
              <div className="h-full bg-red-soft" style={{ width: `${Math.max(2, progressOf(work, pos) * 100)}%` }} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => player.play(work)}
            aria-label={`${t.common.continue}: ${l(work.title)}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/25 transition-colors hover:border-current"
          >
            <LuPlay size={15} className="translate-x-[1px]" />
          </button>
        </li>
      ))}
    </ul>
  );
}
