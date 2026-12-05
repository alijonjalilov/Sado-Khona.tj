import type { CategoryId, Collection, ContentType, CoverSpec, MoodId } from './types';
import { generatedCollections } from './catalog.generated';
import { works } from './works';

/** Category tiles shown on the home page. Two of them lead to content-type pages. */
export interface CategoryTile {
  id: string;
  /** locale key under `categories.` */
  labelKey: string;
  to: string;
  cover: CoverSpec;
  count: number;
}

const byCat = (c: CategoryId) => works.filter((w) => w.category === c).length;
const byType = (t: ContentType) => works.filter((w) => w.type === t).length;

export const getHomeCategories = (): CategoryTile[] => ([
  { id: 'audiobooks', labelKey: 'audiobooks', to: '/audiobooks', cover: { tone: 'red', motif: 'arch' }, count: byType('audiobook') },
  { id: 'podcasts', labelKey: 'podcasts', to: '/podcasts', cover: { tone: 'cream', motif: 'waves' }, count: byType('podcast') },
  { id: 'literature', labelKey: 'literature', to: '/catalog?cat=literature', cover: { tone: 'ink', motif: 'pages' }, count: byCat('literature') },
  { id: 'poetry', labelKey: 'poetry', to: '/catalog?cat=poetry', cover: { tone: 'paper', motif: 'sun' }, count: byCat('poetry') },
  { id: 'philosophy', labelKey: 'philosophy', to: '/catalog?cat=philosophy', cover: { tone: 'graphite', motif: 'lamp' }, count: byCat('philosophy') },
  { id: 'history', labelKey: 'history', to: '/catalog?cat=history', cover: { tone: 'graphite', motif: 'tile' }, count: byCat('history') },
  { id: 'culture', labelKey: 'culture', to: '/catalog?cat=culture', cover: { tone: 'ink', motif: 'star' }, count: byCat('culture') },
  { id: 'business', labelKey: 'business', to: '/catalog?cat=business', cover: { tone: 'cream', motif: 'lines' }, count: byCat('business') },
  { id: 'kids', labelKey: 'kids', to: '/catalog?cat=kids', cover: { tone: 'red', motif: 'river' }, count: byCat('kids') },
] as CategoryTile[]).filter((c) => c.count > 0);

export const allCategories: CategoryId[] = [
  'literature', 'poetry', 'philosophy', 'history', 'psychology', 'culture', 'business', 'science', 'education', 'kids',
];

const moodCover: Record<MoodId, CoverSpec> = {
  reflect: { tone: 'ink', motif: 'moon' },
  relax: { tone: 'cream', motif: 'waves' },
  inspire: { tone: 'red', motif: 'sun' },
  learn: { tone: 'paper', motif: 'star' },
  story: { tone: 'graphite', motif: 'arch' },
  road: { tone: 'graphite', motif: 'river' },
};

const moodIds = (m: MoodId) => works.filter((w) => w.moods.includes(m)).map((w) => w.id);

/** Mood collections are assembled automatically from each title's `moods` field. */
const buildMoodCollections = (): Collection[] => (['reflect', 'relax', 'inspire', 'learn', 'story'] as MoodId[]).map((m) => ({
  id: `mood-${m}`,
  mood: m,
  title: {
    reflect: { tg: 'Мехоҳам андеша кунам', ru: 'Хочу подумать', en: 'I want to think' },
    relax: { tg: 'Мехоҳам истироҳат кунам', ru: 'Хочу расслабиться', en: 'I want to unwind' },
    inspire: { tg: 'Мехоҳам илҳом гирам', ru: 'Хочу вдохновиться', en: 'I want inspiration' },
    learn: { tg: 'Мехоҳам бештар донам', ru: 'Хочу узнать больше', en: 'I want to learn more' },
    story: { tg: 'Мехоҳам ҳикоя шунавам', ru: 'Хочу услышать историю', en: 'I want a story' },
    road: { tg: 'Барои роҳ', ru: 'Для дороги', en: 'For the road' },
  }[m],
  description: {
    reflect: { tg: 'Китобҳо ва суҳбатҳо барои оромона фикр кардан.', ru: 'Книги и разговоры, после которых хочется помолчать.', en: 'Books and talks that leave you thinking.' },
    relax: { tg: 'Овозҳои ором, шеър ва афсонаҳо.', ru: 'Спокойные голоса, стихи и сказки.', en: 'Calm voices, poems and tales.' },
    inspire: { tg: 'Ҳикояҳо дар бораи ҷасорат ва кашфиёт.', ru: 'Истории о смелости и открытиях.', en: 'Stories of courage and discovery.' },
    learn: { tg: 'Лексияҳо ва подкастҳо, ки чизи навро меомӯзонанд.', ru: 'Лекции и подкасты, которые учат новому.', en: 'Lectures and podcasts that teach something new.' },
    story: { tg: 'Достонҳо, қиссаҳо ва аудиоспектаклҳо.', ru: 'Эпосы, повести и аудиоспектакли.', en: 'Epics, tales and audio plays.' },
    road: { tg: 'Барои мошин, автобус ва қадамзанӣ.', ru: 'Для машины, автобуса и прогулки.', en: 'For the car, the bus and a long walk.' },
  }[m],
  workIds: moodIds(m),
  cover: moodCover[m],
}));

/** Live array (same identity for the whole session); refreshed when content changes. */
export const moodCollections: Collection[] = buildMoodCollections();
export function rebuildMoodCollections() {
  moodCollections.splice(0, moodCollections.length, ...buildMoodCollections());
}

export const curatedCollections: Collection[] = generatedCollections;

export const getAllCollections = (): Collection[] => [...curatedCollections, ...moodCollections];
export const collectionById = (id: string) => getAllCollections().find((c) => c.id === id);
