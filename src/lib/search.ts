import { authors } from '../data/authors';
import { allCategories, getAllCollections } from '../data/collections';
import type { Author, CategoryId, Collection, Work } from '../data/types';
import { works } from '../data/works';
import { dictionaries } from '../locales';
import { normalize } from './format';

const all = (v: Record<string, string>) => Object.values(v).join(' ');

/** Haystacks in all three languages, so a Russian query finds Tajik titles too. Rebuilt per query: content can change in the admin panel. */
const buildWorkIndex = () => works.map((w) => {
  const a = authors.find((x) => x.id === w.authorId);
  const cat = Object.values(dictionaries).map((d) => d.categories[w.category]).join(' ');
  const type = Object.values(dictionaries).map((d) => d.types[w.type]).join(' ');
  return {
    work: w,
    title: normalize(all(w.title) + ' ' + w.coverTitle),
    author: normalize(a ? all(a.name) : ''),
    rest: normalize(`${cat} ${type} ${all(w.short)}`),
  };
});

const buildAuthorIndex = () => authors
  .filter((a) => a.id !== 'editorial')
  .map((a) => ({ author: a, text: normalize(all(a.name)) }));

const buildCategoryIndex = () => allCategories.map((c) => ({
  id: c,
  text: normalize(Object.values(dictionaries).map((d) => d.categories[c]).join(' ')),
}));

const buildCollectionIndex = () => getAllCollections().map((c) => ({ collection: c, text: normalize(all(c.title) + ' ' + all(c.description)) }));

export interface SearchResults {
  works: Work[];
  authors: Author[];
  categories: CategoryId[];
  collections: Collection[];
  total: number;
}

export function search(q: string): SearchResults {
  const terms = normalize(q).split(' ').filter(Boolean);
  if (!terms.length) return { works: [], authors: [], categories: [], collections: [], total: 0 };
  const hit = (text: string) => terms.every((t) => text.includes(t));

  const scored = buildWorkIndex()
    .map((x) => {
      let score = 0;
      if (hit(x.title)) score += 3;
      if (hit(x.author)) score += 2;
      if (!score && hit(`${x.title} ${x.author} ${x.rest}`)) score += 1;
      return { w: x.work, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.w.plays - a.w.plays)
    .map((x) => x.w);

  const res = {
    works: scored,
    authors: buildAuthorIndex().filter((x) => hit(x.text)).map((x) => x.author),
    categories: buildCategoryIndex().filter((x) => hit(x.text)).map((x) => x.id),
    collections: buildCollectionIndex().filter((x) => hit(x.text)).map((x) => x.collection),
  };
  return { ...res, total: res.works.length + res.authors.length + res.categories.length + res.collections.length };
}

export const popularQueries: Record<'tg' | 'ru' | 'en', string[]> = {
  tg: ['Шоҳнома', 'Хайём', 'Айнӣ', 'таърих', 'психология', 'афсона'],
  ru: ['1984', 'Хайям', 'Пушкин', 'история', 'психология', 'сказка'],
  en: ['1984', 'Khayyam', 'Rumi', 'history', 'science', 'podcast'],
};
