import { useMemo, useState } from 'react';
import { LuLock, LuPlay, LuSearch, LuShoppingBag } from 'react-icons/lu';
import { itemKey, pay } from '../data/pay';
import { chapterLocked, lastPurchase, requestLocked, useAccount } from '../lib/account';
import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { isPlayable } from '../data/works';
import type { Chapter, Work } from '../data/types';
import { formatDuration, normalize } from '../lib/format';

import { WaveBars } from './ui';

const initials = (name: string) =>
  name.replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => w && w !== 'ва').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

const date = (d?: string) => (d ? d.split('-').reverse().join('.') : '');

/** Small round avatar: the guest's photo, or initials until a photo is added. */
function GuestAvatar({ ch, on }: { ch: Chapter; on: boolean }) {
  const g = ch.guest!;
  return (
    <span className={`relative inline-flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-graphite ring-1 transition-colors ${on ? 'ring-red-soft' : 'ring-cream/10 group-hover:ring-cream/40'}`}>
      {g.photo ? (
        <img src={g.photo} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="font-serif text-[1.05rem] text-cream/45" aria-hidden="true">{initials(g.name)}</span>
      )}
    </span>
  );
}

export function GuestList({ work }: { work: Work }) {
  const { t, l } = useI18n();
  const player = usePlayer();
  useAccount();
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

      {list.length === 0 ? (
        <p className="mt-10 font-serif text-xl text-cream/60">{t.work.guestsNone}</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-x-10 md:grid-cols-2 xl:grid-cols-3">
          {list.map(({ c, i }) => {
            const on = current && player.chapterIndex === i;
            const g = c.guest!;
            const meta = [date(c.date), partsLabel(g.parts), formatDuration(Math.round(c.durationSec / 60), t)].filter(Boolean).join(' · ');
            return (
              <li key={c.id} className="flex items-center gap-3 border-t border-cream/10">
                <button
                  type="button"
                  disabled={!playable}
                  onClick={() => (on ? player.toggle() : player.play(work, i, 0))}
                  aria-label={`${on && player.playing ? t.common.pause : t.common.play}: ${g.name}`}
                  className="group flex min-w-0 flex-1 items-center gap-4 py-3.5 text-left disabled:cursor-default"
                >
                  <GuestAvatar ch={c} on={on} />
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-serif text-[1.1rem] leading-snug ${on ? 'text-red-soft' : 'group-hover:underline group-hover:underline-offset-4'}`}>{g.name}</span>
                    {g.role && <span className="block truncate text-[0.78rem] text-cream/60">{l(g.role)}</span>}
                    {lastPurchase(itemKey(work, i)) && (
                      <span className="inline-flex items-center gap-1 text-[0.72rem] text-red-soft">
                        <LuShoppingBag size={11} aria-hidden="true" /> {t.profile.purchased}
                      </span>
                    )}
                    <span className="block truncate text-[0.75rem] tabular-nums text-cream/45">{meta}</span>
                  </span>
                  {playable && (
                    <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'bg-red text-paper' : 'border border-cream/20 text-cream/70 group-hover:border-cream group-hover:text-cream'}`}>
                      {on && player.playing ? <WaveBars active className="text-paper" /> : <LuPlay size={14} className="translate-x-[1px]" />}
                    </span>
                  )}
                </button>
                {playable && chapterLocked(work, i) && (
                  <button
                    type="button"
                    onClick={() => requestLocked(work, i)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-cream/20 px-3 text-[0.75rem] text-cream/75 hover:border-cream hover:text-cream"
                    aria-label={`${t.profile.buyBook}: ${g.name}`}
                  >
                    <LuLock size={12} aria-hidden="true" /> {pay().episodePrice} {t.profile.currency}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
