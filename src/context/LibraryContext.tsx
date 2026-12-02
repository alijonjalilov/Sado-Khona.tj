/*
 * Personal library state.
 * All reads/writes go through `LibraryRepository`. Version 1 uses LocalLibraryRepository (localStorage).
 * When a backend with user accounts appears, implement the same interface over HTTP
 * (e.g. GET/PUT /api/me/library) and swap it in `repository` below — components do not change.
 */
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { load, save } from '../lib/storage';

export interface Position {
  chapterIndex: number;
  time: number;
  duration: number;
  updatedAt: number;
  finished?: boolean;
}
export interface HistoryEntry { workId: string; chapterIndex: number; at: number }
export interface Playlist { id: string; name: string; workIds: string[]; createdAt: number }
export interface Bookmark { id: string; workId: string; chapterIndex: number; time: number; createdAt: number }
export interface Download { workId: string; chapterIndex: number; at: number }

export interface LibraryState {
  version: 1;
  favorites: string[];
  positions: Record<string, Position>;
  history: HistoryEntry[];
  playlists: Playlist[];
  bookmarks: Bookmark[];
  downloads: Download[];
  searches: string[];
}

export interface LibraryRepository {
  read(): LibraryState;
  write(state: LibraryState): void;
}

const EMPTY: LibraryState = { version: 1, favorites: [], positions: {}, history: [], playlists: [], bookmarks: [], downloads: [], searches: [] };

class LocalLibraryRepository implements LibraryRepository {
  read(): LibraryState {
    return { ...EMPTY, ...load<Partial<LibraryState>>('library', {}) };
  }
  write(state: LibraryState) {
    save('library', state);
  }
}

const repository: LibraryRepository = new LocalLibraryRepository();
const uid = () => Math.random().toString(36).slice(2, 10);

interface LibraryApi extends LibraryState {
  isFavorite(id: string): boolean;
  toggleFavorite(id: string): boolean;
  savePosition(workId: string, p: Omit<Position, 'updatedAt'>): void;
  getPosition(workId: string): Position | undefined;
  removePosition(workId: string): void;
  pushHistory(workId: string, chapterIndex: number): void;
  clearHistory(): void;
  createPlaylist(name: string): Playlist;
  deletePlaylist(id: string): void;
  togglePlaylistItem(playlistId: string, workId: string): void;
  addBookmark(b: Omit<Bookmark, 'id' | 'createdAt'>): void;
  removeBookmark(id: string): void;
  addDownload(workId: string, chapterIndex: number): void;
  pushSearch(q: string): void;
  clearSearches(): void;
}

const Ctx = createContext<LibraryApi | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(() => repository.read());
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    repository.write(state);
  }, [state]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'sado-khona:library') setState(repository.read());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const patch = useCallback((fn: (s: LibraryState) => Partial<LibraryState>) => setState((s) => ({ ...s, ...fn(s) })), []);

  const api = useMemo<LibraryApi>(
    () => ({
      ...state,
      isFavorite: (id) => state.favorites.includes(id),
      toggleFavorite: (id) => {
        const added = !state.favorites.includes(id);
        patch((s) => ({ favorites: added ? [id, ...s.favorites] : s.favorites.filter((x) => x !== id) }));
        return added;
      },
      savePosition: (workId, p) => patch((s) => ({ positions: { ...s.positions, [workId]: { ...p, updatedAt: Date.now() } } })),
      getPosition: (workId) => state.positions[workId],
      removePosition: (workId) =>
        patch((s) => {
          const next = { ...s.positions };
          delete next[workId];
          return { positions: next };
        }),
      pushHistory: (workId, chapterIndex) =>
        patch((s) => ({
          history: [{ workId, chapterIndex, at: Date.now() }, ...s.history.filter((h) => !(h.workId === workId && h.chapterIndex === chapterIndex))].slice(0, 100),
        })),
      clearHistory: () => patch(() => ({ history: [] })),
      createPlaylist: (name) => {
        const p: Playlist = { id: uid(), name: name.trim(), workIds: [], createdAt: Date.now() };
        patch((s) => ({ playlists: [p, ...s.playlists] }));
        return p;
      },
      deletePlaylist: (id) => patch((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      togglePlaylistItem: (pid, wid) =>
        patch((s) => ({
          playlists: s.playlists.map((p) =>
            p.id !== pid ? p : { ...p, workIds: p.workIds.includes(wid) ? p.workIds.filter((x) => x !== wid) : [...p.workIds, wid] },
          ),
        })),
      addBookmark: (b) => patch((s) => ({ bookmarks: [{ ...b, id: uid(), createdAt: Date.now() }, ...s.bookmarks] })),
      removeBookmark: (id) => patch((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== id) })),
      addDownload: (workId, chapterIndex) =>
        patch((s) => ({
          downloads: [{ workId, chapterIndex, at: Date.now() }, ...s.downloads.filter((d) => !(d.workId === workId && d.chapterIndex === chapterIndex))],
        })),
      pushSearch: (q) => {
        const v = q.trim();
        if (v.length < 2) return;
        patch((s) => ({ searches: [v, ...s.searches.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8) }));
      },
      clearSearches: () => patch(() => ({ searches: [] })),
    }),
    [state, patch],
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLibrary() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLibrary outside LibraryProvider');
  return c;
}
