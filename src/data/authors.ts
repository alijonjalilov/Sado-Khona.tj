import type { Author } from './types';

export const authors: Author[] = [
  {
    id: 'orwell',
    name: { tg: 'Ҷорҷ Оруэлл', ru: 'Джордж Оруэлл', en: 'George Orwell' },
    years: '1903–1950',
    bio: {
      tg: 'Нависанда ва рӯзноманигори бритониёӣ. Романҳои «1984» ва «Хоҷагии ҳайвонот» ӯро яке аз овозҳои асосии асри XX дар бораи озодӣ ва қудрат кардаанд.',
      ru: 'Британский писатель и журналист. Романы «1984» и «Скотный двор» сделали его одним из главных голосов XX века о свободе и власти.',
      en: 'British novelist and journalist. “Nineteen Eighty-Four” and “Animal Farm” made him one of the defining 20th-century voices on freedom and power.',
    },
  },
  {
    id: 'firdawsi',
    name: { tg: 'Абулқосим Фирдавсӣ', ru: 'Абулькасим Фирдоуси', en: 'Abolqasem Ferdowsi' },
    years: '940–1020',
    bio: {
      tg: 'Шоири бузурги форсу тоҷик, офарандаи «Шоҳнома» — достони ҳамосии таърихи қадими эронизабонон, ки сӣ сол навишта шудааст.',
      ru: 'Великий персидско-таджикский поэт, автор «Шахнаме» — эпоса о древней истории иранских народов, над которым он работал тридцать лет.',
      en: 'The great Persian-Tajik poet behind the “Shahnameh”, the epic of the ancient Iranian world he spent thirty years writing.',
    },
  },
  {
    id: 'saadi',
    name: { tg: 'Саъдии Шерозӣ', ru: 'Саади Ширази', en: 'Saadi Shirazi' },
    years: 'с. 1210–1292',
    bio: {
      tg: 'Шоир ва мутафаккир, муаллифи «Гулистон» ва «Бӯстон». Ҳикматҳои ӯ то имрӯз дар забони мардум зиндаанд.',
      ru: 'Поэт и мыслитель, автор «Гулистана» и «Бустана». Его афоризмы до сих пор живут в повседневной речи.',
      en: 'Poet and thinker, author of the “Gulistan” and the “Bustan”, whose sayings still live in everyday speech.',
    },
  },
  {
    id: 'khayyam',
    name: { tg: 'Умари Хайём', ru: 'Омар Хайям', en: 'Omar Khayyam' },
    years: '1048–1131',
    bio: {
      tg: 'Риёзидон, ситорашинос ва шоир. Рубоиёти ӯ — андешаҳои кӯтоҳ дар бораи ҳаёт, вақт ва шодӣ — ба даҳҳо забон тарҷума шудаанд.',
      ru: 'Математик, астроном и поэт. Его рубаи — короткие размышления о жизни, времени и радости — переведены на десятки языков.',
      en: 'Mathematician, astronomer and poet whose quatrains on life, time and joy have been translated into dozens of languages.',
    },
  },
  {
    id: 'ayni',
    name: { tg: 'Садриддин Айнӣ', ru: 'Садриддин Айни', en: 'Sadriddin Ayni' },
    years: '1878–1954',
    bio: {
      tg: 'Асосгузори адабиёти навини тоҷик, олим ва нависанда. «Ёддоштҳо» манзараи зиндаи Бухорои охири асри XIX аст.',
      ru: 'Основоположник новой таджикской литературы, учёный и писатель. «Воспоминания» — живая панорама Бухары конца XIX века.',
      en: 'Founder of modern Tajik literature, scholar and writer. His “Memoirs” are a vivid portrait of late 19th-century Bukhara.',
    },
  },
  {
    id: 'rudaki',
    name: { tg: 'Абӯабдуллоҳи Рӯдакӣ', ru: 'Абу Абдуллах Рудаки', en: 'Abu Abdullah Rudaki' },
    years: '858–941',
    bio: {
      tg: 'Одамушшуаро — падари шеъри форсу тоҷик. Шеърҳои ӯ сода, мусиқӣ ва пур аз меҳри зиндагӣ мебошанд.',
      ru: 'Адам поэтов — родоначальник персидско-таджикской поэзии. Его стихи просты, музыкальны и полны любви к жизни.',
      en: 'Called the father of Persian-Tajik poetry; his verse is plain, musical and full of love for life.',
    },
  },
  {
    id: 'pushkin',
    name: { tg: 'Александр Пушкин', ru: 'Александр Пушкин', en: 'Alexander Pushkin' },
    years: '1799–1837',
    bio: {
      tg: 'Шоир ва нависандаи рус, асосгузори забони адабии муосири рус.',
      ru: 'Русский поэт и прозаик, создатель современного русского литературного языка.',
      en: 'Russian poet and prose writer, regarded as the founder of modern Russian literary language.',
    },
  },
  {
    id: 'chekhov',
    name: { tg: 'Антон Чехов', ru: 'Антон Чехов', en: 'Anton Chekhov' },
    years: '1860–1904',
    bio: {
      tg: 'Нависанда ва драматурги рус, устоди ҳикояи кӯтоҳ.',
      ru: 'Русский писатель и драматург, мастер короткого рассказа.',
      en: 'Russian writer and playwright, a master of the short story.',
    },
  },
  {
    id: 'rumi',
    name: { tg: 'Ҷалолиддини Балхӣ (Румӣ)', ru: 'Джалаладдин Руми', en: 'Jalaluddin Rumi' },
    years: '1207–1273',
    bio: {
      tg: 'Шоир ва орифи бузург, ки дар Балх таваллуд шудааст. «Маснавии маънавӣ» яке аз китобҳои бузурги ҳикмати ҷаҳон аст.',
      ru: 'Поэт и мистик, родившийся в Балхе. «Маснави» — одна из великих книг мировой мудрости.',
      en: 'Poet and mystic born in Balkh; the “Masnavi” is one of the great books of world wisdom.',
    },
  },
  {
    id: 'jami',
    name: { tg: 'Абдураҳмони Ҷомӣ', ru: 'Абдуррахман Джами', en: 'Abdurrahman Jami' },
    years: '1414–1492',
    bio: {
      tg: 'Шоир, олим ва мутафаккир, муаллифи «Ҳафт авранг» ва «Баҳористон».',
      ru: 'Поэт, учёный и мыслитель, автор «Семи престолов» и «Бахаристана».',
      en: 'Poet, scholar and thinker, author of the “Seven Thrones” and the “Baharistan”.',
    },
  },
  {
    id: 'editorial',
    name: { tg: 'Таҳририяи САДОХОНА', ru: 'Редакция SADO-KHONA', en: 'SADO-KHONA Editorial' },
    bio: {
      tg: 'Барномаҳои аслии платформа. Дар ин версияи намоишӣ ҳамаи онҳо ҳамчун намуна оварда шудаанд.',
      ru: 'Собственные программы платформы. В этой демо-версии они приведены как образец будущего каталога.',
      en: 'The platform’s own programmes. In this demo version they are examples of the future catalogue.',
    },
  },
];

export const authorById = (id: string) => authors.find((a) => a.id === id);
