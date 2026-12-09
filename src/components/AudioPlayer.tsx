import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  LuBookmark, LuChevronDown, LuChevronUp, LuCircleAlert, LuListMusic, LuLoader, LuMoon, LuPause, LuPlay,
  LuRotateCcw, LuRotateCw, LuSkipBack, LuSkipForward, LuTrash2, LuVolume2, LuVolumeX, LuX,
} from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { SLEEP_OPTIONS, SPEEDS, usePlayer, usePlayerTime } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import { fill, formatTime } from '../lib/format';
import { Link } from '../lib/router';
import { Cover } from './Cover';
import { WaveBars } from './ui';

function IconBtn({ label, onClick, children, className = '', disabled, pressed }: { label: string; onClick: () => void; children: ReactNode; className?: string; disabled?: boolean; pressed?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-[background,opacity] hover:bg-cream/10 disabled:opacity-30 disabled:hover:bg-transparent ${className}`}
    >
      {children}
    </button>
  );
}

function Progress({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const p = usePlayer();
  const { time, duration } = usePlayerTime();
  const pct = duration ? (time / duration) * 100 : 0;
  return (
    <div className={`flex items-center gap-3 text-[0.72rem] tabular-nums text-cream/60 ${className}`}>
      <span className="w-10 text-right">{formatTime(time)}</span>
      <input
        type="range"
        className="range flex-1"
        min={0}
        max={duration || 0}
        step={0.1}
        value={Math.min(time, duration || 0)}
        onChange={(e) => p.seek(Number(e.target.value))}
        aria-label={t.player.progress}
        aria-valuetext={`${formatTime(time)} / ${formatTime(duration)}`}
        style={{ ['--p' as string]: `${pct}%` }}
      />
      <span className="w-10">{formatTime(duration)}</span>
    </div>
  );
}

function PlayBtn({ big }: { big?: boolean }) {
  const { t } = useI18n();
  const p = usePlayer();
  const s = big ? 'h-16 w-16' : 'h-11 w-11';
  const i = big ? 26 : 19;
  return (
    <button
      type="button"
      onClick={p.toggle}
      aria-label={p.playing ? t.player.pause : t.player.play}
      className={`${s} inline-flex shrink-0 items-center justify-center rounded-full bg-cream text-ink transition-transform hover:scale-105 active:scale-95`}
    >
      {p.loading && p.playing ? <LuLoader size={i} className="animate-spin" /> : p.playing ? <LuPause size={i} /> : <LuPlay size={i} className="translate-x-[2px]" />}
    </button>
  );
}

function Transport({ big }: { big?: boolean }) {
  const { t } = useI18n();
  const p = usePlayer();
  const last = !p.work || p.chapterIndex >= p.work.chapters.length - 1;
  return (
    <div className={`flex items-center justify-center ${big ? 'gap-4 sm:gap-6' : 'gap-1'}`}>
      <IconBtn label={t.player.back} onClick={() => p.skip(-15)}>
        <LuRotateCcw size={big ? 22 : 18} />
      </IconBtn>
      <IconBtn label={t.player.prev} onClick={p.prev}>
        <LuSkipBack size={big ? 22 : 18} />
      </IconBtn>
      <PlayBtn big={big} />
      <IconBtn label={t.player.next} onClick={p.next} disabled={last}>
        <LuSkipForward size={big ? 22 : 18} />
      </IconBtn>
      <IconBtn label={t.player.forward} onClick={() => p.skip(30)}>
        <LuRotateCw size={big ? 22 : 18} />
      </IconBtn>
    </div>
  );
}

/** Small popover anchored above its button; closes on outside click / Escape. */
function Popover({ button, children, label }: { button: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen((v) => !v)} className="inline-flex h-10 min-w-10 items-center justify-center rounded-full px-2 text-[0.8rem] font-medium hover:bg-cream/10">
        {button(open)}
      </button>
      {open && (
        <div role="menu" className="absolute bottom-12 right-0 z-10 min-w-40 animate-rise rounded-xl border border-cream/10 bg-graphite p-1.5 shadow-2xl">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function MenuItem({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={!!on} onClick={onClick} className={`flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left text-sm hover:bg-cream/10 ${on ? 'text-cream' : 'text-cream/70'}`}>
      {children}
      {on && <span className="h-1.5 w-1.5 rounded-full bg-red-soft" />}
    </button>
  );
}

function SpeedControl() {
  const { t } = useI18n();
  const p = usePlayer();
  return (
    <Popover label={t.player.speed} button={() => <span className="tabular-nums">{p.rate}×</span>}>
      {(close) =>
        SPEEDS.map((s) => (
          <MenuItem key={s} on={p.rate === s} onClick={() => { p.setRate(s); close(); }}>
            {s}×
          </MenuItem>
        ))
      }
    </Popover>
  );
}

function useSleepLabel() {
  const { t } = useI18n();
  const p = usePlayer();
  const [, tick] = useState(0);
  useEffect(() => {
    if (p.sleep.mode !== 'timer') return;
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [p.sleep]);
  if (p.sleep.mode === 'timer') return fill(t.player.sleepActive, { t: formatTime((p.sleep.endsAt - Date.now()) / 1000) });
  if (p.sleep.mode === 'end') return t.player.sleepEnd;
  return null;
}

function SleepControl() {
  const { t } = useI18n();
  const p = usePlayer();
  const label = useSleepLabel();
  return (
    <Popover
      label={t.player.sleep}
      button={() => (
        <span className={`flex items-center gap-1.5 ${p.sleep.mode !== 'off' ? 'text-red-soft' : ''}`}>
          <LuMoon size={17} />
          {label && <span className="hidden tabular-nums xl:inline">{label}</span>}
        </span>
      )}
    >
      {(close) => (
        <>
          <p className="px-3 pb-1 pt-1.5 text-xs text-cream/45">{t.player.sleep}</p>
          <MenuItem on={p.sleep.mode === 'off'} onClick={() => { p.setSleep({ mode: 'off' }); close(); }}>{t.player.sleepOff}</MenuItem>
          {SLEEP_OPTIONS.map((m) => (
            <MenuItem key={m} on={p.sleep.mode === 'timer' && p.sleep.minutes === m} onClick={() => { p.setSleep({ mode: 'timer', minutes: m, endsAt: Date.now() + m * 60000 }); close(); }}>
              {fill(t.player.sleepMin, { n: m })}
            </MenuItem>
          ))}
          <MenuItem on={p.sleep.mode === 'end'} onClick={() => { p.setSleep({ mode: 'end' }); close(); }}>{t.player.sleepEnd}</MenuItem>
        </>
      )}
    </Popover>
  );
}

function Volume() {
  const { t } = useI18n();
  const p = usePlayer();
  const v = p.muted ? 0 : p.volume;
  return (
    <div className="hidden items-center gap-1 lg:flex">
      <IconBtn label={p.muted ? t.player.unmute : t.player.mute} onClick={p.toggleMute}>
        {v === 0 ? <LuVolumeX size={18} /> : <LuVolume2 size={18} />}
      </IconBtn>
      <input type="range" className="range w-24" min={0} max={1} step={0.01} value={v} onChange={(e) => p.setVolume(Number(e.target.value))} aria-label={t.player.volume} style={{ ['--p' as string]: `${v * 100}%` }} />
    </div>
  );
}

function ErrorLine() {
  const { t } = useI18n();
  const p = usePlayer();
  if (!p.error) return null;
  return (
    <p role="alert" className="flex items-center gap-2 text-[0.78rem] text-red-soft">
      <LuCircleAlert size={14} className="shrink-0" /> {t.player.error}
    </p>
  );
}

function Expanded() {
  const { t, l } = useI18n();
  const p = usePlayer();
  const lib = useLibrary();
  const [tab, setTab] = useState<'chapters' | 'bookmarks'>('chapters');
  const w = p.work!;
  const author = authorById(w.authorId);
  const marks = lib.bookmarks.filter((b) => b.workId === w.id);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && p.setExpanded(false);
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', esc);
    };
  }, [p]);

  return (
    <div role="dialog" aria-modal="true" aria-label={t.player.nowPlaying} className="fixed inset-0 z-[60] animate-sheet overflow-y-auto bg-ink">
      <div className="wrap flex min-h-full flex-col pb-10 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <IconBtn label={t.player.collapse} onClick={() => p.setExpanded(false)}>
            <LuChevronDown size={24} />
          </IconBtn>
          <p className="text-sm text-cream/55">{t.player.nowPlaying}</p>
          <IconBtn label={t.player.close} onClick={p.close}>
            <LuX size={20} />
          </IconBtn>
        </div>

        <div className="mt-6 grid grid-cols-1 flex-1 gap-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div className="flex flex-col items-center">
            <div className="w-[min(72vw,420px)]">
              <Cover uid="expanded" spec={w.cover} title={w.coverTitle} subtitle={l(author?.name)} className="shadow-2xl" />
            </div>
            <div className="mt-8 w-full max-w-[520px] text-center">
              <p className="text-sm text-cream/55">{l(w.chapters[p.chapterIndex]?.title)}</p>
              <h2 className="mt-2 font-serif text-[1.8rem] leading-tight sm:text-[2.2rem]">
                <Link to={`/work/${w.id}`} onClick={() => p.setExpanded(false)} className="hover:underline hover:underline-offset-4">
                  {l(w.title)}
                </Link>
              </h2>
              <p className="mt-1 text-cream/60">{l(author?.name)}</p>
              <p className="mt-3 inline-flex rounded-full border border-red-soft/50 px-3 py-1 text-[0.72rem] text-red-soft">{t.player.demoBadge}</p>
              <Progress className="mt-7" />
              <div className="mt-5">
                <Transport big />
              </div>
              <div className="mt-4"><ErrorLine /></div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {SPEEDS.map((s) => (
                  <button key={s} type="button" aria-pressed={p.rate === s} onClick={() => p.setRate(s)} className="chip h-8 px-3 tabular-nums">
                    {s}×
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2">
                <SleepControl />
                <IconBtn label={t.player.addBookmark} onClick={p.addBookmark}>
                  <LuBookmark size={18} />
                </IconBtn>
              </div>
            </div>
          </div>

          <div className="lg:pt-4">
            <div className="flex gap-6 border-b border-cream/10" role="tablist">
              {(['chapters', 'bookmarks'] as const).map((k) => (
                <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`-mb-px border-b-2 pb-3 text-[0.95rem] ${tab === k ? 'border-red-soft text-cream' : 'border-transparent text-cream/50 hover:text-cream'}`}>
                  {k === 'chapters' ? t.player.chapters : t.player.bookmarks}
                  {k === 'bookmarks' && marks.length > 0 && <span className="ml-1.5 text-cream/45">{marks.length}</span>}
                </button>
              ))}
            </div>
            {tab === 'chapters' ? (
              <ol className="mt-2">
                {w.chapters.map((c, i) => {
                  const cur = i === p.chapterIndex;
                  return (
                    <li key={c.id}>
                      <button type="button" onClick={() => p.play(w, i, 0)} aria-current={cur ? 'true' : undefined} className={`flex w-full items-center gap-4 border-b border-cream/10 py-3.5 text-left transition-colors hover:text-cream ${cur ? 'text-cream' : 'text-cream/65'}`}>
                        <span className="w-6 text-sm tabular-nums text-cream/40">{i + 1}</span>
                        <span className="flex-1 font-serif text-[1.05rem]">{l(c.title)}</span>
                        {cur && <WaveBars active={p.playing} className="text-red-soft" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : marks.length ? (
              <ul className="mt-2">
                {marks.map((b) => (
                  <li key={b.id} className="flex items-center gap-3 border-b border-cream/10 py-3">
                    <button type="button" onClick={() => p.play(w, b.chapterIndex, b.time)} className="flex flex-1 items-center gap-4 text-left text-cream/80 hover:text-cream">
                      <LuBookmark size={16} className="text-red-soft" />
                      <span className="font-serif">{l(w.chapters[b.chapterIndex]?.title)}</span>
                      <span className="ml-auto text-sm tabular-nums text-cream/50">{formatTime(b.time)}</span>
                    </button>
                    <IconBtn label={t.library.remove} onClick={() => lib.removeBookmark(b.id)}>
                      <LuTrash2 size={15} />
                    </IconBtn>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 max-w-sm text-sm text-cream/55">{t.player.noBookmarks}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Persistent bottom player. Desktop: full control bar. Phone: compact bar above the tab bar. */
export function AudioPlayer() {
  const { t, l } = useI18n();
  const p = usePlayer();
  const { time, duration } = usePlayerTime();
  const on = !!p.work;
  // expose the bar's height as --player-h, so full-screen sections can stop above it
  useEffect(() => {
    const root = document.documentElement;
    const el = document.querySelector<HTMLElement>('[data-player-bar]');
    if (!on || !el) {
      root.style.setProperty('--player-h', '0px');
      return;
    }
    const ro = new ResizeObserver(() => root.style.setProperty('--player-h', `${window.innerWidth >= 768 ? el.offsetHeight : 0}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty('--player-h', '0px');
    };
  }, [on]);
  if (!p.work) return null;
  const w = p.work;
  const author = authorById(w.authorId);
  const pct = duration ? (time / duration) * 100 : 0;

  return (
    <>
      <section data-player-bar data-bottom-ui aria-label={t.player.nowPlaying} className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-50 animate-sheet md:bottom-0">
        {/* Mobile compact bar */}
        <div className="relative mx-2 mb-2 overflow-hidden rounded-2xl border border-cream/10 bg-graphite/95 shadow-2xl backdrop-blur-md md:hidden">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-cream/10">
            <div className="h-full bg-red-soft transition-[width] duration-300" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex items-center gap-3 p-2 pr-2.5">
            <button type="button" onClick={() => p.setExpanded(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={t.player.expand}>
              <div className="w-10 shrink-0">
                <Cover uid="mini-m" spec={w.cover} bare label="" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-serif text-[0.98rem] leading-tight">{l(w.title)}</p>
                <p className="truncate text-[0.72rem] text-cream/55">{p.error ? t.player.error : l(w.chapters[p.chapterIndex]?.title)}</p>
              </div>
            </button>
            <IconBtn label={t.player.back} onClick={() => p.skip(-15)}>
              <LuRotateCcw size={17} />
            </IconBtn>
            <PlayBtn />
          </div>
        </div>

        {/* Desktop bar */}
        <div className="hidden border-t border-cream/10 bg-ink/95 backdrop-blur-md md:block">
          <div className="wrap grid h-[84px] grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] items-center gap-6">
            <div className="flex min-w-0 items-center gap-3.5">
              <button type="button" onClick={() => p.setExpanded(true)} className="w-12 shrink-0" aria-label={t.player.expand}>
                <Cover uid="mini-d" spec={w.cover} bare label="" />
              </button>
              <div className="min-w-0">
                <Link to={`/work/${w.id}`} className="block truncate font-serif text-[1.02rem] hover:underline hover:underline-offset-4">
                  {l(w.title)}
                </Link>
                <p className="flex items-center gap-2 truncate text-[0.75rem] text-cream/55">
                  <WaveBars active={p.playing} className="text-red-soft" />
                  <span className="truncate">{l(author?.name)} <span className="opacity-40">/</span> {l(w.chapters[p.chapterIndex]?.title)}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <Transport />
              {p.error ? <ErrorLine /> : <Progress />}
            </div>
            <div className="flex items-center justify-end gap-0.5">
              <SpeedControl />
              <SleepControl />
              <IconBtn label={t.player.addBookmark} onClick={p.addBookmark}>
                <LuBookmark size={17} />
              </IconBtn>
              <Volume />
              <IconBtn label={t.player.expand} onClick={() => p.setExpanded(true)}>
                <LuChevronUp size={19} />
              </IconBtn>
              <IconBtn label={t.player.chapters} onClick={() => p.setExpanded(true)} className="xl:hidden">
                <LuListMusic size={17} />
              </IconBtn>
              <IconBtn label={t.player.close} onClick={p.close}>
                <LuX size={17} />
              </IconBtn>
            </div>
          </div>
        </div>
      </section>
      {p.expanded && <Expanded />}
    </>
  );
}
