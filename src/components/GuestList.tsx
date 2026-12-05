import { useMemo, useState } from 'react';
import { LuPause, LuPlay, LuSearch } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { isPlayable } from '../data/works';
import type { Chapter, Work } from '../data/types';
import { formatDuration, normalize } from '../lib/format';

import { WaveBars } from './ui';

const initials = (name: string) =>
  name.replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => w && w !== 'ва').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const date = (d?: string) => (d ? d.split('-').reverse().join('.') : '');

/** Guest photo in the site's arch frame; initials until a photo is added. */
function GuestPortrait({ ch }: { ch: Chapter }) {
  const g = ch.guest!;
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden bg-graphite" style={{ clipPath: 'url(#guest-arch)' }}>
      {g.photo ? (
        <img src={g.photo} alt="" loading="lazy" className="h-full w-full object-cover grayscale transition-[filter] duration-500 group-hover:grayscale-0" />
      ) : (
        <span className="flex h-full w-full items-end justify-center pb-[18%] font-serif text-[clamp(2.2rem,5vw,3.2rem)] text-cream/25" aria-hidden="true">
          {initials(g.name)}
        </span>
      )}
    </div>
  );
}

export function GuestList({ work }: { work: Work }) {
  const { t, l } = useI18n();
  const player = usePlayer();
  const [q, setQ] = useState('');
  const playable = isPlayable(work);
  const current = player.isCurrent(work.id);

  // newest broadcast first; keep the chapter index for playback
  const list = useMemo(() => {
    const terms = normalize(q).split(' ').filter(Boolean);
    return work.chapters
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.guest && terms.every((x) => normalize(c.guest!.name).includes(x)))
      .sort((a, b) => (b.c.date ?? '').localeCompare(a.c.date ?? '') || b.i - a.i);
  }, [work, q]);

  const partsLabel = (p?: number[]) => {
    if (!p?.length) return '';
    if (p.length === 1) return t.work.part.replace('{n}', String(p[0]));
    return t.work.parts.replace('{n}', `${p.slice(0, -1).join(', ')} ${t.work.and} ${p[p.length - 1]}`);
  };

  return (
    <section className="wrap mt-24">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="section-title">
          {t.work.guests} <span className="text-cream/35 tabular-nums">{work.chapters.length}</span>
        </h2>
        <label className="relative block w-full sm:w-72">
          <LuSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cream/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.work.guestsFind}
            aria-label={t.work.guestsFind}
            className="h-11 w-full rounded-full border border-cream/15 bg-transparent pl-10 pr-4 text-sm placeholder:text-cream/35 focus:border-cream/50 focus:outline-none"
          />
        </label>
      </div>

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="guest-arch" clipPathUnits="objectBoundingBox">
          <path d="M0 1 V0.36 C0 0.2 0.24 0.11 0.5 0 C0.76 0.11 1 0.2 1 0.36 V1 Z" />
        </clipPath>
      </svg>
      {list.length === 0 ? (
        <p className="mt-10 font-serif text-xl text-cream/60">{t.work.guestsNone}</p>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 xl:grid-cols-5">
          {list.map(({ c, i }) => {
            const on = current && player.chapterIndex === i;
            const g = c.guest!;
            const meta = [partsLabel(g.parts), formatDuration(Math.round(c.durationSec / 60), t)].filter(Boolean).join(' · ');
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={!playable}
                  onClick={() => (on ? player.toggle() : player.play(work, i, 0))}
                  aria-label={`${on && player.playing ? t.common.pause : t.common.play}: ${g.name}`}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <div className="relative">
                    <GuestPortrait ch={c} />
                    {playable && (
                      <span className={`absolute bottom-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 ${on ? 'bg-red text-paper' : 'bg-cream text-ink opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>
                        {on && player.playing ? <LuPause size={16} /> : <LuPlay size={16} className="translate-x-[1px]" />}
                      </span>
                    )}
                  </div>
                  <p className={`mt-4 font-serif text-[1.2rem] leading-snug ${on ? 'text-red-soft' : 'group-hover:underline group-hover:underline-offset-4'}`}>
                    {on && <WaveBars active={player.playing} className="mr-2 text-red-soft" />}
                    {g.name}
                  </p>
                  {g.role && <p className="mt-0.5 text-[0.8rem] text-cream/60">{l(g.role)}</p>}
                  <p className="mt-1.5 text-[0.75rem] tabular-nums text-cream/45">{date(c.date)}</p>
                  {meta && <p className="text-[0.75rem] text-cream/45">{meta}</p>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
