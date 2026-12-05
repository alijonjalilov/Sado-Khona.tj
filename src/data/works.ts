import { generatedWorks } from './catalog.generated';
import { listeningClosed } from './site';
import type { Work } from './types';

/* The real catalogue — generated from the R2 upload list by scripts/gen-catalog.py.
   Live array: the admin panel edits it in place through src/data/store.ts. */
export const works: Work[] = generatedWorks;

export const workById = (id: string) => works.find((w) => w.id === id);
export const playableChapters = (w: Work) => w.chapters.filter((c) => !!c.audio);
export const isPlayable = (w: Work) => w.audioStatus !== 'soon' && playableChapters(w).length > 0 && !listeningClosed();
