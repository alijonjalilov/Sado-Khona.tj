export type Lang = 'tg' | 'ru' | 'en';
export type L10n = Record<Lang, string>;

export type ContentType = 'audiobook' | 'podcast' | 'lecture' | 'story';

export type CategoryId =
  | 'literature'
  | 'poetry'
  | 'history'
  | 'psychology'
  | 'culture'
  | 'business'
  | 'science'
  | 'education'
  | 'kids'
  | 'philosophy';

export type MoodId = 'reflect' | 'relax' | 'inspire' | 'learn' | 'story' | 'road';

/** Language the recording itself is in (not the interface language). */
export type WorkLanguage = 'tg' | 'ru' | 'en' | 'fa';

/**
 * Audio availability:
 *  - full: real recordings (chapter `audio` = full URL, e.g. on Cloudflare R2).
 *  - demo: a short generated test sound is attached so the player can be tried.
 *          It is NOT a recording of the work.
 *  - soon: no audio yet — the UI shows a clear message instead of a Play button.
 */
export type AudioStatus = 'full' | 'demo' | 'soon';

export type CoverMotif =
  | 'arch' | 'star' | 'waves' | 'sun' | 'lines' | 'rings' | 'moon' | 'tile' | 'eye' | 'river'
  | 'dawn' | 'knives' | 'growth' | 'barn' | 'magnifier' | 'tunnel' | 'blossom' | 'pages' | 'lamp';
export type CoverTone = 'red' | 'ink' | 'cream' | 'graphite' | 'paper';

export interface CoverSpec {
  tone: CoverTone;
  motif: CoverMotif;
  /** Optional short line printed on the cover (e.g. a numeral). */
  mark?: string;
}

export interface Chapter {
  id: string;
  title: L10n;
  /** Nominal length of the full chapter in the finished audiobook (seconds). */
  durationSec: number;
  /** Relative URL of the playable file, only when audioStatus = 'demo'. */
  audio?: string;
}

export interface Author {
  id: string;
  name: L10n;
  years?: string;
  bio: L10n;
}

export interface Work {
  id: string;
  type: ContentType;
  title: L10n;
  /** Title as printed on the cover, in the work's own language. */
  coverTitle: string;
  authorId: string;
  /** Narrator / host, when relevant. */
  voice?: L10n;
  category: CategoryId;
  language: WorkLanguage;
  short: L10n;
  about: L10n;
  quote?: L10n;
  durationMin: number;
  /** Typical length of one sitting: a chapter, an episode or a lecture part (minutes). */
  sessionMin: number;
  chapters: Chapter[];
  rating: number;
  plays: number;
  addedAt: string;
  year?: string;
  cover: CoverSpec;
  moods: MoodId[];
  audioStatus: AudioStatus;
  editorsChoice?: boolean;
}

export interface Collection {
  id: string;
  title: L10n;
  description: L10n;
  workIds: string[];
  cover: CoverSpec;
  mood?: MoodId;
}
