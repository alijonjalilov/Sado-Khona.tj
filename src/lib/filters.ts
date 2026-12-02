import type { CategoryId, ContentType, MoodId, Work, WorkLanguage } from '../data/types';
import { normalize } from './format';
import { authorById } from '../data/authors';

export type DurationBucket = 'any' | 'short' | 'medium' | 'long';
export type SortKey = 'popular' | 'new' | 'rating' | 'short';

export interface Filters {
  q: string;
  type: ContentType | 'all';
  cat: CategoryId | 'all';
  dur: DurationBucket;
  lang: WorkLanguage | 'all';
  mood: MoodId | 'all';
  sort: SortKey;
}

export function readFilters(qs: URLSearchParams): Filters {
  return {
    q: qs.get('q') ?? '',
    type: (qs.get('type') as Filters['type']) || 'all',
    cat: (qs.get('cat') as Filters['cat']) || 'all',
    dur: (qs.get('dur') as DurationBucket) || 'any',
    lang: (qs.get('rec') as Filters['lang']) || 'all',
    mood: (qs.get('mood') as Filters['mood']) || 'all',
    sort: (qs.get('sort') as SortKey) || 'popular',
  };
}

const inBucket = (min: number, b: DurationBucket) =>
  b === 'any' || (b === 'short' && min <= 60) || (b === 'medium' && min > 60 && min <= 240) || (b === 'long' && min > 240);

export function applyFilters(list: Work[], f: Filters): Work[] {
  const terms = normalize(f.q).split(' ').filter(Boolean);
  const out = list.filter((w) => {
    if (f.type !== 'all' && w.type !== f.type) return false;
    if (f.cat !== 'all' && w.category !== f.cat) return false;
    if (f.lang !== 'all' && w.language !== f.lang) return false;
    if (f.mood !== 'all' && !w.moods.includes(f.mood)) return false;
    if (!inBucket(w.durationMin, f.dur)) return false;
    if (terms.length) {
      const a = authorById(w.authorId);
      const hay = normalize(`${Object.values(w.title).join(' ')} ${w.coverTitle} ${a ? Object.values(a.name).join(' ') : ''}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  const sorters: Record<SortKey, (a: Work, b: Work) => number> = {
    popular: (a, b) => b.plays - a.plays,
    new: (a, b) => b.addedAt.localeCompare(a.addedAt),
    rating: (a, b) => b.rating - a.rating || b.plays - a.plays,
    short: (a, b) => a.durationMin - b.durationMin,
  };
  return out.sort(sorters[f.sort]);
}
