/*
 * Live content store. The site reads `works`, `authors`, `curatedCollections` as plain arrays;
 * the admin panel changes them through `saveContent()`, which mutates those arrays in place,
 * persists through the ContentRepository and notifies React (see ContentContext).
 *
 * Repository:
 *  - API_URL empty  → LocalContentRepository (demo: localStorage of this browser)
 *  - API_URL set    → RemoteContentRepository (your Railway server: GET/PUT /api/content)
 */
import { API_URL } from '../config';
import { dictionaries } from '../locales';
import { load, save } from '../lib/storage';
import { authors } from './authors';
import { curatedCollections, rebuildMoodCollections } from './collections';
import type { Author, Collection, L10n, Lang } from './types';
import { generatedRetiredAudio } from './catalog.generated';
import { bindPay, DEFAULT_PAY, type PaySettings } from './pay';
import { bindSite, DEFAULT_SITE, type SiteSettings } from './site';
import { works } from './works';

export type HomeSectionId = 'editors' | 'popular' | 'categories' | 'moods' | 'new' | 'continue';
export interface HomeSettings {
  /** Fixed "pick of the day"; null = rotate daily among playable titles. */
  heroPickId: string | null;
  sections: { id: HomeSectionId; visible: boolean }[];
  /** Access mode: open / listening off / closed (see site.ts). */
  site?: SiteSettings;
  /** Paid access (see pay.ts). */
  pay?: PaySettings;
}

export interface ContentState {
  version: 1;
  works: typeof works;
  authors: Author[];
  collections: Collection[];
  home: HomeSettings;
  /** Interface text overrides: "hero.title" → { tg, ru, en } */
  texts: Record<string, Partial<L10n>>;
  updatedAt: number;
  /** Which built-in catalogue the saved state was made from; a different one means the saved copy is stale. */
  seed?: string;
  /** Ids of the built-in titles that existed when this copy was saved (to spot titles added later). */
  seedIds?: string[];
}

export const DEFAULT_HOME: HomeSettings = {
  heroPickId: null,
  sections: (['editors', 'popular', 'categories', 'moods', 'new', 'continue'] as HomeSectionId[]).map((id) => ({ id, visible: true })),
  site: DEFAULT_SITE,
  pay: DEFAULT_PAY,
};

export const home: HomeSettings = structuredClone(DEFAULT_HOME);
bindSite(home.site);
bindPay(home.pay);

const clone = <T,>(v: T): T => structuredClone(v);

/* Pristine copies (seed) for "reset all edits" and for text overrides. */
/** Bump when the built-in catalogue is replaced wholesale (not on every regeneration). */
export const SEED_TAG = 'real-2026-12b';

const SEED: ContentState = {
  seed: SEED_TAG,
  version: 1,
  works: clone(works),
  authors: clone(authors),
  collections: clone(curatedCollections),
  home: clone(DEFAULT_HOME),
  texts: {},
  updatedAt: 0,
};
const DICT_SEED = clone(dictionaries);

let texts: Record<string, Partial<L10n>> = {};

/* ── text paths ───────────────────────────────────────── */
type Tree = Record<string, unknown>;
export function flattenDict(obj: unknown, prefix = '', out: Record<string, string> = {}) {
  if (typeof obj === 'string') out[prefix] = obj;
  else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) flattenDict(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}
function setPath(root: Tree, path: string, value: string) {
  const keys = path.split('.');
  let cur: Tree = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const next = cur[keys[i]];
    if (!next || typeof next !== 'object') return;
    cur = next as Tree;
  }
  if (typeof cur[keys[keys.length - 1]] === 'string') cur[keys[keys.length - 1]] = value;
}
export const seedText = (lang: Lang, path: string) => flattenDict(DICT_SEED[lang])[path] ?? '';

function applyTexts(next: Record<string, Partial<L10n>>) {
  // restore pristine dictionaries, then apply overrides
  for (const lang of Object.keys(dictionaries) as Lang[]) {
    const flat = flattenDict(DICT_SEED[lang]);
    for (const [p, v] of Object.entries(flat)) setPath(dictionaries[lang] as unknown as Tree, p, v);
    for (const [p, v] of Object.entries(next)) if (v[lang]) setPath(dictionaries[lang] as unknown as Tree, p, v[lang]!);
  }
  texts = next;
}

/* ── subscription ─────────────────────────────────────── */
let version = 0;
const listeners = new Set<() => void>();
export const subscribeContent = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getContentVersion = () => version;

function apply(s: ContentState) {
  works.splice(0, works.length, ...clone(s.works));
  authors.splice(0, authors.length, ...clone(s.authors));
  curatedCollections.splice(0, curatedCollections.length, ...clone(s.collections));
  Object.assign(home, clone(s.home));
  bindSite(home.site);
  bindPay(home.pay);
  applyTexts(clone(s.texts));
  rebuildMoodCollections();
  version++;
  listeners.forEach((l) => l());
}

export function snapshot(): ContentState {
  return { seed: SEED_TAG, seedIds: SEED.works.map((w) => w.id), version: 1, works: clone(works), authors: clone(authors), collections: clone(curatedCollections), home: clone(home), texts: clone(texts), updatedAt: Date.now() };
}

/* ── repositories ─────────────────────────────────────── */
export interface ContentRepository {
  load(): Promise<ContentState | null>;
  save(state: ContentState, token: string | null): Promise<void>;
}

class LocalContentRepository implements ContentRepository {
  async load() {
    return load<ContentState | null>('content', null);
  }
  async save(state: ContentState) {
    save('content', state);
  }
}

class RemoteContentRepository implements ContentRepository {
  async load() {
    const r = await fetch(`${API_URL}/api/content`);
    if (!r.ok || r.status === 204) return null; // 204 = nothing saved yet → built-in catalogue
    return (await r.json()) as ContentState;
  }
  async save(state: ContentState, token: string | null) {
    const r = await fetch(`${API_URL}/api/content`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(state),
    });
    if (!r.ok) throw new Error(`save failed: ${r.status}`);
  }
}

export const contentRepository: ContentRepository = API_URL ? new RemoteContentRepository() : new LocalContentRepository();

/**
 * The built-in catalogue is regenerated as more audio is uploaded. A copy saved in the panel earlier keeps
 * the admin's edits, but must still pick up (a) titles added to the catalogue since, and (b) new parts of
 * titles whose saved part list is a subset of the new one. Titles the admin deleted stay deleted.
 */
function mergeNewUploads(s: ContentState): ContentState {
  const known = new Set(s.seedIds ?? s.works.map((w) => w.id));
  const saved = new Map(s.works.map((w) => [w.id, w]));
  const works = s.works.map((w) => {
    const fresh = SEED.works.find((x) => x.id === w.id);
    if (!fresh) return w;
    const freshAudio = new Set([...fresh.chapters.map((c) => c.audio), ...generatedRetiredAudio]);
    if (!w.chapters.every((c) => !c.audio || freshAudio.has(c.audio))) return w; // admin changed the parts by hand
    if (JSON.stringify(w.chapters) === JSON.stringify(fresh.chapters)) return w;
    return { ...w, chapters: clone(fresh.chapters), durationMin: fresh.durationMin, sessionMin: fresh.sessionMin, addedAt: fresh.addedAt };
  });
  const added = SEED.works.filter((x) => !saved.has(x.id) && !known.has(x.id));
  const collections = s.collections.map((c) => {
    const fresh = SEED.collections.find((x) => x.id === c.id);
    const extra = fresh ? fresh.workIds.filter((id) => added.some((a) => a.id === id) && !c.workIds.includes(id)) : [];
    return extra.length ? { ...c, workIds: [...c.workIds, ...extra] } : c;
  });
  const authors = [...s.authors, ...SEED.authors.filter((a) => !s.authors.some((x) => x.id === a.id) && added.some((w) => w.authorId === a.id))];
  return { ...s, works: [...works, ...clone(added)], authors, collections, seedIds: SEED.works.map((w) => w.id) };
}

/** Load saved content once at start-up (falls back to the built-in demo catalogue). */
export async function initContent() {
  try {
    const s = await contentRepository.load();
    // Saved copy made from the old demo catalogue → ignore it and show the real catalogue.
    if (s && s.version === 1 && s.seed === SEED_TAG) apply(mergeNewUploads({ ...SEED, ...s, home: { ...DEFAULT_HOME, ...s.home } }));
  } catch {
    /* keep demo catalogue */
  }
}

/** Change content: `fn` edits a draft copy; the result is applied to the site and saved. */
export async function saveContent(fn: (draft: ContentState) => void, token: string | null) {
  const draft = snapshot();
  fn(draft);
  draft.updatedAt = Date.now();
  await contentRepository.save(draft, token);
  apply(draft);
}

export async function resetContent(token: string | null) {
  const s = clone(SEED);
  s.updatedAt = Date.now();
  await contentRepository.save(s, token);
  apply(s);
}
