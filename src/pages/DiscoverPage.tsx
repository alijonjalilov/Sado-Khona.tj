import { useMemo } from 'react';
import { LuShuffle } from 'react-icons/lu';
import { AudioCard } from '../components/AudioCard';
import { EmptyState, SoundLine } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import type { MoodId } from '../data/types';
import { isPlayable, works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { fill, formatDuration } from '../lib/format';
import { navigate, setQuery, useLocation } from '../lib/router';

const TIMES = [5, 15, 30, 60, 120] as const;
const MOODS: MoodId[] = ['inspire', 'learn', 'relax', 'reflect', 'road'];

export default function DiscoverPage() {
  const { t } = useI18n();
  const player = usePlayer();
  const { query } = useLocation();
  useMeta(t.meta.discover.title, t.meta.discover.description);

  const time = Number(query.get('time')) || 15;
  const mood = (query.get('mood') as MoodId) || 'inspire';
  const timeKey = String(time) as keyof typeof t.discover.times;

  const byTime = useMemo(
    () => works.filter((w) => w.sessionMin <= time).sort((a, b) => b.sessionMin - a.sessionMin || b.plays - a.plays).slice(0, 8),
    [time],
  );
  const byMood = useMemo(() => works.filter((w) => w.moods.includes(mood)).sort((a, b) => b.rating - a.rating).slice(0, 8), [mood]);
  const idx = TIMES.indexOf(time as (typeof TIMES)[number]);

  const surprise = () => {
    const pool = works.filter(isPlayable);
    const w = pool[Math.floor(Math.random() * pool.length)];
    player.play(w);
    navigate(`/work/${w.id}`);
  };

  return (
    <div className="pt-28 sm:pt-32">
      <div className="wrap">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.discover.title}</h1>
            <p className="lede mt-5 max-w-xl text-cream/70">{t.discover.intro}</p>
          </div>
          <button type="button" onClick={surprise} className="btn-ghost">
            <LuShuffle size={16} /> {t.discover.surprise}
          </button>
        </header>
      </div>

      {/* LISTEN BY TIME — a time ruler */}
      <section className="mt-16 bg-graphite py-16 sm:py-20" aria-labelledby="by-time">
        <div className="wrap">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-end">
            <div>
              <h2 id="by-time" className="section-title">{t.discover.timeTitle}</h2>
              <p className="mt-3 max-w-md text-cream/60">{t.discover.timeIntro}</p>
            </div>
            <p className="font-serif text-[clamp(4.5rem,13vw,9rem)] leading-none text-red-soft" aria-live="polite">
              {t.discover.times[timeKey]}
            </p>
          </div>

          <div className="relative mt-12" role="radiogroup" aria-label={t.discover.timeTitle}>
            <div className="absolute inset-x-[10%] top-[22px] h-px bg-cream/20" aria-hidden="true" />
            <div
              className="absolute left-[10%] top-[21px] h-[3px] bg-red-soft transition-[width] duration-500 ease-[var(--ease-soft)]"
              style={{ width: `${(Math.max(0, idx) / (TIMES.length - 1)) * 80}%` }}
              aria-hidden="true"
            />
            <div className="relative grid grid-cols-5">
              {TIMES.map((m, i) => {
                const on = m === time;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setQuery({ time: String(m) })}
                    className="group flex flex-col items-center gap-3"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ${
                        on ? 'scale-110 border-red-soft bg-red-soft text-paper' : i <= idx ? 'border-red-soft bg-graphite' : 'border-cream/30 bg-graphite group-hover:border-cream'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    </span>
                    <span className={`text-center text-[0.8rem] sm:text-sm ${on ? 'text-cream' : 'text-cream/55'}`}>{t.discover.times[String(m) as keyof typeof t.discover.times]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div key={time} className="mt-14 animate-fade">
            <p className="mb-6 text-sm text-cream/50">{fill(t.discover.timeResult, { t: t.discover.times[timeKey] })}</p>
            {byTime.length ? (
              <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-4">
                {byTime.map((w) => (
                  <div key={w.id}>
                    <AudioCard work={w} />
                    <p className="mt-2 text-[0.75rem] text-red-soft">
                      {formatDuration(w.sessionMin, t)} — {t.discover.session}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text={t.discover.none} />
            )}
          </div>
        </div>
      </section>

      {/* BY MOOD */}
      <section className="wrap mt-24" aria-labelledby="by-mood">
        <h2 id="by-mood" className="section-title">{t.discover.moodTitle}</h2>
        <SoundLine className="mt-8 h-10 w-full text-cream/15" bars={110} seed={7} />
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2" role="radiogroup" aria-label={t.discover.moodTitle}>
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mood === m}
              onClick={() => setQuery({ mood: m })}
              className={`font-serif text-[clamp(1.6rem,4vw,2.8rem)] leading-tight transition-colors ${mood === m ? 'text-cream underline decoration-red-soft decoration-2 underline-offset-[10px]' : 'text-cream/35 hover:text-cream/80'}`}
            >
              {t.moods[m]}
            </button>
          ))}
        </div>
        <div key={mood} className="mt-12 grid animate-fade grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-4">
          {byMood.map((w) => (
            <AudioCard key={w.id} work={w} />
          ))}
        </div>
      </section>
    </div>
  );
}
