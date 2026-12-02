import type { CategoryId, Collection, ContentType, CoverSpec, MoodId } from './types';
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

export const getHomeCategories = (): CategoryTile[] => [
  { id: 'audiobooks', labelKey: 'audiobooks', to: '/audiobooks', cover: { tone: 'red', motif: 'arch' }, count: byType('audiobook') },
  { id: 'podcasts', labelKey: 'podcasts', to: '/podcasts', cover: { tone: 'cream', motif: 'waves' }, count: byType('podcast') },
  { id: 'history', labelKey: 'history', to: '/catalog?cat=history', cover: { tone: 'graphite', motif: 'tile' }, count: byCat('history') },
  { id: 'psychology', labelKey: 'psychology', to: '/catalog?cat=psychology', cover: { tone: 'paper', motif: 'rings' }, count: byCat('psychology') },
  { id: 'culture', labelKey: 'culture', to: '/catalog?cat=culture', cover: { tone: 'ink', motif: 'star' }, count: byCat('culture') },
  { id: 'business', labelKey: 'business', to: '/catalog?cat=business', cover: { tone: 'cream', motif: 'lines' }, count: byCat('business') },
  { id: 'science', labelKey: 'science', to: '/catalog?cat=science', cover: { tone: 'graphite', motif: 'sun' }, count: byCat('science') },
  { id: 'education', labelKey: 'education', to: '/catalog?mood=learn', cover: { tone: 'red', motif: 'eye' }, count: works.filter((w) => w.moods.includes('learn')).length },
];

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

export const curatedCollections: Collection[] = [
  {
    id: 'persian-classics',
    title: { tg: 'Классикаи форсу тоҷик', ru: 'Персидско-таджикская классика', en: 'Persian-Tajik Classics' },
    description: {
      tg: 'Ҳазор соли шеър ва ҳикмат: аз Рӯдакӣ то Ҷомӣ.',
      ru: 'Тысяча лет поэзии и мудрости: от Рудаки до Джами.',
      en: 'A thousand years of poetry and wisdom, from Rudaki to Jami.',
    },
    workIds: ['rudaki-poems', 'shahnameh-rustam', 'khayyam-rubaiyat', 'gulistan', 'masnavi', 'yusuf-zulaykha'],
    cover: { tone: 'red', motif: 'tile' },
  },
  {
    id: 'tajik-voices',
    title: { tg: 'Бо забони тоҷикӣ', ru: 'На таджикском языке', en: 'In Tajik' },
    description: {
      tg: 'Ҳама чизе, ки бо забони модарӣ садо медиҳад.',
      ru: 'Всё, что звучит на таджикском.',
      en: 'Everything recorded in Tajik.',
    },
    workIds: works.filter((w) => w.language === 'tg').map((w) => w.id),
    cover: { tone: 'cream', motif: 'arch' },
  },
  {
    id: 'short-listens',
    title: { tg: 'То 15 дақиқа', ru: 'До 15 минут', en: 'Under 15 minutes' },
    description: {
      tg: 'Барои танаффуси қаҳва ё роҳи кӯтоҳ.',
      ru: 'На перерыв или короткую дорогу.',
      en: 'For a coffee break or a short trip.',
    },
    workIds: works.filter((w) => w.sessionMin <= 15).map((w) => w.id),
    cover: { tone: 'graphite', motif: 'rings' },
  },
  {
    id: 'russian-prose',
    title: { tg: 'Насри русӣ ва ҷаҳонӣ', ru: 'Русская и мировая проза', en: 'Russian and World Prose' },
    description: {
      tg: 'Оруэлл, Пушкин, Чехов ва аудиоспектакл.',
      ru: 'Оруэлл, Пушкин, Чехов и аудиоспектакль.',
      en: 'Orwell, Pushkin, Chekhov and an audio play.',
    },
    workIds: ['1984', 'belkin-tales', 'chekhov-stories', 'letter-khujand'],
    cover: { tone: 'ink', motif: 'lines' },
  },
  {
    id: 'for-kids',
    title: { tg: 'Барои оила ва кӯдакон', ru: 'Для семьи и детей', en: 'For families and children' },
    description: {
      tg: 'Афсонаҳо ва ҳикояҳое, ки якҷоя гӯш кардан мумкин аст.',
      ru: 'Сказки и истории, которые можно слушать вместе.',
      en: 'Tales and stories to listen to together.',
    },
    workIds: ['lion-star', 'ilm-baroi-hama', 'shahnameh-rustam', 'khonai-sukhan'],
    cover: { tone: 'paper', motif: 'moon' },
  },
];

export const getAllCollections = (): Collection[] => [...curatedCollections, ...moodCollections];
export const collectionById = (id: string) => getAllCollections().find((c) => c.id === id);
