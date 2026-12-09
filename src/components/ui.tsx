import type { ReactNode } from 'react';
import { LuHeart, LuLoader, LuPause, LuPlay } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { useToast } from '../context/ToastContext';
import type { Work } from '../data/types';
import { isPlayable } from '../data/works';
import { listeningClosed, siteMessage } from '../data/site';
import { requireAccount } from '../lib/account';
import { useReveal } from '../hooks/useReveal';
import { formatDuration } from '../lib/format';
import { Link, navigate } from '../lib/router';

/** Animated equaliser bars — shown on whatever is currently playing. */
export function WaveBars({ active = true, className = '' }: { active?: boolean; className?: string }) {
  return (
    <span className={`inline-flex h-3.5 items-end gap-[2px] ${className}`} aria-hidden="true">
      {[0, 0.2, 0.4, 0.1].map((d, i) => (
        <span
          key={i}
          className={`w-[3px] origin-bottom rounded-sm bg-current ${active ? 'animate-wave' : ''}`}
          style={{ height: '100%', animationDelay: `${d}s`, transform: active ? undefined : 'scaleY(0.35)' }}
        />
      ))}
    </span>
  );
}

/** Decorative sound line used in heroes — the same line continues as the player's progress bar. */
export function SoundLine({ className = '', bars = 96, seed = 3 }: { className?: string; bars?: number; seed?: number }) {
  const h = Array.from({ length: bars }, (_, i) => {
    const x = i / bars;
    const env = Math.sin(Math.PI * x) ** 0.6;
    return 4 + env * (10 + 26 * Math.abs(Math.sin(i * 0.37 * seed) * Math.cos(i * 0.11 + seed)));
  });
  return (
    <svg viewBox={`0 0 ${bars * 6} 80`} preserveAspectRatio="none" className={className} aria-hidden="true">
      {h.map((v, i) => (
        <rect key={i} x={i * 6} y={40 - v} width="2" height={v * 2} rx="1" fill="currentColor" />
      ))}
    </svg>
  );
}

export function SectionHeader({ title, sub, to, linkLabel, light }: { title: string; sub?: string; to?: string; linkLabel?: string; light?: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 sm:mb-10">
      <div className="max-w-2xl">
        <h2 className="section-title">{title}</h2>
        {sub && <p className={`section-sub mt-2 text-[0.98rem] ${light ? 'text-ink/60' : 'text-cream/60'}`}>{sub}</p>}
      </div>
      {to && linkLabel && (
        <Link to={to} className={`text-sm underline decoration-1 underline-offset-[6px] transition-colors ${light ? 'decoration-ink/30 hover:decoration-ink' : 'decoration-cream/30 hover:decoration-cream'}`}>
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export function Reveal({ children, className = '', as: As = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'div' }) {
  const ref = useReveal<HTMLElement>();
  return (
    <As ref={ref as never} className={`reveal ${className}`}>
      {children}
    </As>
  );
}

/** Round play button for cards. If no audio exists it renders a quiet status label instead. */
export function PlayControl({ work, size = 'md', light }: { work: Work; size?: 'sm' | 'md' | 'lg'; light?: boolean }) {
  const { t, l, lang } = useI18n();
  const player = usePlayer();
  const current = player.isCurrent(work.id);
  const playing = current && player.playing;
  const dims = { sm: 'h-9 w-9', md: 'h-11 w-11', lg: 'h-14 w-14' }[size];
  const icon = { sm: 15, md: 17, lg: 22 }[size];

  if (!isPlayable(work)) {
    return (
      <span className={`inline-flex h-7 items-center whitespace-nowrap rounded-full border px-3 text-[0.72rem] ${light ? 'border-ink/20 text-ink/60' : 'border-cream/20 text-cream/60'}`}>
        {listeningClosed() && work.audioStatus !== 'soon' ? siteMessage(lang).title : t.common.soon}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (current) player.toggle();
        else player.play(work);
      }}
      aria-label={`${playing ? t.common.pause : t.common.play}: ${l(work.title)}`}
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full transition-[transform,background] duration-200 hover:scale-105 active:scale-95 ${
        light ? 'bg-ink text-cream hover:bg-red' : 'bg-cream text-ink hover:bg-paper'
      }`}
    >
      {current && player.loading ? <LuLoader size={icon} className="animate-spin" /> : playing ? <LuPause size={icon} /> : <LuPlay size={icon} className="translate-x-[1px]" />}
    </button>
  );
}

export function FavoriteButton({ work, withLabel, light }: { work: Work; withLabel?: boolean; light?: boolean }) {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const toast = useToast();
  const on = lib.isFavorite(work.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${on ? t.common.favRemove : t.common.favAdd}: ${l(work.title)}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!requireAccount(() => (toast(t.profile.signInToSave), navigate('/profile')))) return;
        toast(lib.toggleFavorite(work.id) ? t.common.favAdded : t.common.favRemoved);
      }}
      className={withLabel ? (light ? 'btn-ghost-dark' : 'btn-ghost') : `inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${light ? 'hover:bg-ink/5' : 'hover:bg-cream/10'}`}
    >
      <LuHeart size={18} className={on ? 'fill-red-soft text-red-soft' : ''} />
      {withLabel && <span>{on ? t.common.favRemove : t.common.favAdd}</span>}
    </button>
  );
}

/** "Аудиокитоб  /  11 соат 30 дақ" — compact facts line. */
export function WorkFacts({ work, light }: { work: Work; light?: boolean }) {
  const { t } = useI18n();
  return (
    <p className={`flex flex-wrap gap-x-3 text-[0.78rem] ${light ? 'text-ink/55' : 'text-cream/55'}`}>
      <span>{t.types[work.type]}</span>
      <span aria-hidden="true" className="opacity-40">/</span>
      <span>{formatDuration(work.durationMin, t)}</span>
      {work.audioStatus === 'demo' && (
        <span className={`basis-full ${light ? 'text-red' : 'text-red-soft'}`}>{t.common.demo}</span>
      )}
    </p>
  );
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-5 border-t border-current/15 py-10">
      <p className="max-w-lg font-serif text-xl leading-snug opacity-80">{text}</p>
      {action}
    </div>
  );
}
