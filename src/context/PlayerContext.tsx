/*
 * Global audio player built on one HTML5 <audio> element that lives for the whole session.
 * The provider sits above the router, so navigation never interrupts playback.
 * Time updates go through a separate context so that pages do not re-render 4× per second.
 */
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Work } from '../data/types';
import { pay } from '../data/pay';
import { chapterLocked, requestLocked } from '../lib/account';
import { isPlayable, workById } from '../data/works';
import { fill, formatTime } from '../lib/format';
import { load, save } from '../lib/storage';
import { useI18n } from './I18nContext';
import { useLibrary } from './LibraryContext';
import { useToast } from './ToastContext';

export const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
export const SLEEP_OPTIONS = [5, 15, 30, 60] as const;

export type Sleep = { mode: 'off' } | { mode: 'end' } | { mode: 'timer'; endsAt: number; minutes: number };

interface PlayerState {
  work: Work | null;
  chapterIndex: number;
  playing: boolean;
  loading: boolean;
  error: boolean;
  rate: number;
  volume: number;
  muted: boolean;
  sleep: Sleep;
  expanded: boolean;
}

interface PlayerApi extends PlayerState {
  play(work: Work, chapterIndex?: number, startAt?: number): boolean;
  toggle(): void;
  pause(): void;
  seek(sec: number): void;
  skip(delta: number): void;
  next(): void;
  prev(): void;
  setRate(r: number): void;
  setVolume(v: number): void;
  toggleMute(): void;
  setSleep(s: Sleep): void;
  setExpanded(v: boolean): void;
  addBookmark(): void;
  close(): void;
  isCurrent(workId: string): boolean;
}

interface TimeState { time: number; duration: number }

const Ctx = createContext<PlayerApi | null>(null);
const TimeCtx = createContext<TimeState>({ time: 0, duration: 0 });

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const toast = useToast();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  if (!audioRef.current && typeof Audio !== 'undefined') {
    audioRef.current = new Audio();
    audioRef.current.preload = 'metadata';
  }
  const audio = audioRef.current!;

  const saved = load<{ workId?: string; rate?: number; volume?: number }>('player', {});
  const [state, setState] = useState<PlayerState>(() => ({
    work: saved.workId ? workById(saved.workId) ?? null : null,
    chapterIndex: saved.workId ? lib.getPosition(saved.workId)?.chapterIndex ?? 0 : 0,
    playing: false,
    loading: false,
    error: false,
    rate: saved.rate ?? 1,
    volume: saved.volume ?? 0.9,
    muted: false,
    sleep: { mode: 'off' },
    expanded: false,
  }));
  const [time, setTime] = useState<TimeState>({ time: 0, duration: 0 });

  // Refs keep event handlers in sync without re-binding listeners.
  const stateRef = useRef(state);
  stateRef.current = state;
  const libRef = useRef(lib);
  libRef.current = lib;
  const tRef = useRef(t);
  tRef.current = t;
  const pendingSeek = useRef<number | null>(null);
  const previewAsked = useRef(0);
  const lastSaved = useRef(0);
  const restored = useRef(false);

  const set = useCallback((p: Partial<PlayerState>) => setState((s) => ({ ...s, ...p })), []);

  const persistPosition = useCallback(
    (finished = false) => {
      const s = stateRef.current;
      if (!s.work || !audio.src) return;
      libRef.current.savePosition(s.work.id, {
        chapterIndex: s.chapterIndex,
        time: finished ? 0 : audio.currentTime,
        duration: audio.duration || 0,
        finished,
      });
    },
    [audio],
  );

  const loadChapter = useCallback(
    (work: Work, index: number, startAt: number, autoplay: boolean, record = true) => {
      const ch = work.chapters[index];
      if (!ch?.audio) return;
      // paid programme episodes may be previewed for a minute (see onTime); everything else locked stops here
      const preview = work.type === 'podcast' && pay().episodePreviewSec > 0;
      if (chapterLocked(work, index) && !preview) {
        // paywall: stop here and send the listener to the account page
        if (autoplay) {
          audio.pause();
          requestLocked(work, index);
        }
        return;
      }
      pendingSeek.current = startAt > 0 ? startAt : null;
      audio.src = ch.audio;
      audio.playbackRate = stateRef.current.rate;
      setTime({ time: startAt, duration: 0 });
      set({ work, chapterIndex: index, error: false, loading: true });
      save('player', { workId: work.id, rate: stateRef.current.rate, volume: stateRef.current.volume });
      if (record) libRef.current.pushHistory(work.id, index);
      if (autoplay) {
        audio.play().catch((e) => {
          if (e?.name !== 'AbortError') set({ playing: false, loading: false });
        });
      }
    },
    [audio, set],
  );

  // Restore last session (paused) so the bar shows where the listener stopped.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const s = stateRef.current;
    if (s.work && isPlayable(s.work)) {
      const pos = lib.getPosition(s.work.id);
      loadChapter(s.work, pos?.chapterIndex ?? 0, pos && !pos.finished ? pos.time : 0, false, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Audio element events.
  useEffect(() => {
    audio.volume = state.volume;
    const onMeta = () => {
      if (pendingSeek.current !== null && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(pendingSeek.current, Math.max(0, audio.duration - 1));
        pendingSeek.current = null;
      }
      setTime({ time: audio.currentTime, duration: audio.duration });
      set({ loading: false });
    };
    const onTime = () => {
      const s = stateRef.current;
      if (s.work && chapterLocked(s.work, s.chapterIndex) && audio.currentTime >= pay().episodePreviewSec) {
        // end of the free minute: stop, rewind, and offer to buy this episode
        audio.pause();
        audio.currentTime = 0;
        if (Date.now() - previewAsked.current > 3000) {
          previewAsked.current = Date.now();
          requestLocked(s.work, s.chapterIndex);
        }
        return;
      }
      setTime({ time: audio.currentTime, duration: audio.duration || 0 });
      const now = Date.now();
      if (now - lastSaved.current > 3000) {
        lastSaved.current = now;
        persistPosition();
      }
    };
    const onPlay = () => set({ playing: true, error: false });
    const onPlaying = () => set({ loading: false });
    const onWaiting = () => set({ loading: true });
    const onPause = () => {
      set({ playing: false });
      persistPosition();
    };
    const onError = () => {
      if (!audio.src) return;
      set({ error: true, playing: false, loading: false });
    };
    const onEnded = () => {
      const s = stateRef.current;
      if (!s.work) return;
      if (s.sleep.mode === 'end') {
        set({ sleep: { mode: 'off' }, playing: false });
        toast(tRef.current.player.sleepDone);
        persistPosition();
        return;
      }
      const nextIndex = s.chapterIndex + 1;
      if (nextIndex < s.work.chapters.length && s.work.chapters[nextIndex].audio) {
        loadChapter(s.work, nextIndex, 0, true);
      } else {
        persistPosition(true);
        set({ playing: false });
        toast(tRef.current.player.ended);
      }
    };
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audio]);

  // Save on tab close.
  useEffect(() => {
    const h = () => persistPosition();
    window.addEventListener('pagehide', h);
    return () => window.removeEventListener('pagehide', h);
  }, [persistPosition]);

  // Sleep timer countdown.
  useEffect(() => {
    if (state.sleep.mode !== 'timer') return;
    const endsAt = state.sleep.endsAt;
    const id = window.setInterval(() => {
      if (Date.now() >= endsAt) {
        audio.pause();
        set({ sleep: { mode: 'off' } });
        toast(tRef.current.player.sleepDone);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.sleep, audio, set, toast]);

  // Media Session: lock-screen / headset controls on phones.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !state.work) return;
    const w = state.work;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${l(w.title)} — ${l(w.chapters[state.chapterIndex]?.title)}`,
      artist: 'SADO-KHONA',
      album: l(w.title),
      artwork: [{ src: 'images/icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
  }, [state.work, state.chapterIndex, l]);

  const api = useMemo<PlayerApi>(() => {
    const a: PlayerApi = {
      ...state,
      isCurrent: (id) => state.work?.id === id,
      play: (work, chapterIndex, startAt) => {
        if (!isPlayable(work)) return false;
        const same = state.work?.id === work.id;
        if (same && chapterIndex === undefined && startAt === undefined && audio.src) {
          if (audio.paused) audio.play().catch(() => {});
          return true;
        }
        let index = chapterIndex ?? 0;
        let at = startAt ?? 0;
        if (chapterIndex === undefined) {
          const pos = lib.getPosition(work.id);
          if (pos && !pos.finished) {
            index = pos.chapterIndex;
            at = pos.time;
            if (at > 3) toast(fill(t.player.resumed, { t: formatTime(at) }));
          }
        }
        if (state.work && !same) persistPosition();
        loadChapter(work, index, at, true);
        return true;
      },
      toggle: () => {
        if (!audio.src) return;
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
      },
      pause: () => audio.pause(),
      seek: (sec) => {
        if (!Number.isFinite(audio.duration)) return;
        audio.currentTime = Math.max(0, Math.min(sec, audio.duration - 0.05));
        setTime({ time: audio.currentTime, duration: audio.duration });
      },
      skip: (d) => a.seek(audio.currentTime + d),
      next: () => {
        if (!state.work) return;
        const i = state.chapterIndex + 1;
        if (i < state.work.chapters.length) loadChapter(state.work, i, 0, !audio.paused || state.playing);
      },
      prev: () => {
        if (!state.work) return;
        if (audio.currentTime > 5 || state.chapterIndex === 0) return a.seek(0);
        loadChapter(state.work, state.chapterIndex - 1, 0, !audio.paused);
      },
      setRate: (r) => {
        audio.playbackRate = r;
        set({ rate: r });
        save('player', { workId: state.work?.id, rate: r, volume: state.volume });
      },
      setVolume: (v) => {
        audio.volume = v;
        audio.muted = false;
        set({ volume: v, muted: false });
        save('player', { workId: state.work?.id, rate: state.rate, volume: v });
      },
      toggleMute: () => {
        audio.muted = !audio.muted;
        set({ muted: audio.muted });
      },
      setSleep: (s) => set({ sleep: s }),
      setExpanded: (v) => set({ expanded: v }),
      addBookmark: () => {
        if (!state.work) return;
        lib.addBookmark({ workId: state.work.id, chapterIndex: state.chapterIndex, time: audio.currentTime });
        toast(t.player.bookmarkAdded);
      },
      close: () => {
        persistPosition();
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        set({ work: null, playing: false, expanded: false, error: false });
        save('player', { rate: state.rate, volume: state.volume });
      },
    };
    return a;
  }, [state, audio, lib, loadChapter, persistPosition, set, t, toast]);

  // Media session handlers use the latest api.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => api.toggle()],
      ['pause', () => api.pause()],
      ['seekbackward', () => api.skip(-15)],
      ['seekforward', () => api.skip(30)],
      ['previoustrack', () => api.prev()],
      ['nexttrack', () => api.next()],
    ];
    for (const [k, h] of handlers) {
      try {
        ms.setActionHandler(k, h);
      } catch {
        /* unsupported action */
      }
    }
  }, [api]);

  return (
    <Ctx.Provider value={api}>
      <TimeCtx.Provider value={time}>{children}</TimeCtx.Provider>
    </Ctx.Provider>
  );
}

export function usePlayer() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePlayer outside PlayerProvider');
  return c;
}
export const usePlayerTime = () => useContext(TimeCtx);
