import { LuPlay } from 'react-icons/lu';
import { AudiobookCard } from '../components/AudiobookCard';
import { AudioCard } from '../components/AudioCard';
import { CategoryCard } from '../components/CategoryCard';
import { ContinueList, inProgress } from '../components/ContinueList';
import { Cover } from '../components/Cover';
import { HeroArt } from '../components/HeroArt';
import { PlayControl, Reveal, SectionHeader } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import { getHomeCategories, moodCollections } from '../data/collections';
import { isPlayable, works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { home, type HomeSectionId } from '../data/store';
import { workById } from '../data/works';
import { type ReactNode, useEffect } from 'react';
import { formatDuration, formatPlays } from '../lib/format';
import { Link, navigate } from '../lib/router';

/** Same pick for everyone on a given day, chosen among titles that can actually play. */
function pickOfTheDay() {
  const fixed = home.heroPickId ? workById(home.heroPickId) : undefined;
  if (fixed) return fixed;
  const playable = works.filter(isPlayable);
  if (!playable.length) return works[0];
  const d = new Date();
  const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return playable[n % playable.length];
}

function Hero() {
  const { t, l } = useI18n();
  const player = usePlayer();
  const pick = pickOfTheDay();
  const first = works.find((w) => w.id === '1984') ?? works.find(isPlayable) ?? pick;
  return (
    <section className="home-hero screen relative overflow-hidden pt-24 sm:pt-28 lg:pt-32">
      <div className="wrap grid w-full grid-cols-1 items-end gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
        <div className="pb-4 lg:pb-0">
          <h1 className="display animate-rise text-[clamp(2.6rem,min(8.4vw,11.5svh),7.2rem)]">{t.hero.title}</h1>
          <p className="lede mt-5 max-w-xl animate-rise sm:mt-6 text-cream/75 [animation-delay:120ms]">{t.hero.subtitle}</p>
          <div className="mt-7 flex animate-rise flex-wrap items-center gap-3 sm:mt-9 [animation-delay:220ms]">
            <button
              type="button"
              className="btn-red h-11 px-5 sm:h-12 sm:px-6"
              onClick={() => {
                player.play(first);
                navigate(`/work/${first.id}`);
              }}
            >
              <LuPlay size={17} /> {t.hero.cta}
            </button>
            <Link to="/catalog" className="btn-ghost h-11 px-5 sm:h-12 sm:px-6">
              {t.hero.browse}
            </Link>
          </div>

          {/* Pick of the day */}
          <div className="mt-[6svh] flex max-w-md animate-rise lg:mt-[5svh] items-center gap-4 border-t border-cream/15 pt-5 [animation-delay:340ms]">
            <Link to={`/work/${pick.id}`} className="w-16 shrink-0" aria-label={l(pick.title)}>
              <Cover uid="pick" spec={pick.cover} bare label="" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="text-[0.78rem] text-red-soft">{t.hero.pick}</p>
              <Link to={`/work/${pick.id}`} className="mt-0.5 block truncate font-serif text-[1.2rem] hover:underline hover:underline-offset-4">
                {l(pick.title)}
              </Link>
              <p className="truncate text-[0.8rem] text-cream/55">
                {l(authorById(pick.authorId)?.name)} <span className="opacity-40">/</span> {formatDuration(pick.durationMin, t)}
              </p>
            </div>
            <PlayControl work={pick} />
          </div>
        </div>
        <div className="relative mx-auto hidden w-full max-w-[460px] animate-fade lg:flex lg:h-[calc(100svh-var(--bottom-h,0px)-9rem)] lg:max-w-none lg:justify-center">
          <HeroArt label={t.hero.imageAlt} className="w-full lg:h-full lg:w-auto" />
        </div>
      </div>
    </section>
  );
}

function Popular() {
  const { t, l, lang } = useI18n();
  const top = [...works].sort((a, b) => b.plays - a.plays || b.chapters.length - a.chapters.length).slice(0, 6);
  return (
    <Reveal className="screen wrap mt-28">
      <SectionHeader title={t.home.popular} sub={t.home.popularSub} to="/catalog?sort=popular" linkLabel={t.home.seeAll} />
      <ol className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
        {top.map((w, i) => (
          <li key={w.id} className={`group relative flex items-center gap-4 border-t border-cream/15 py-3 sm:gap-5 sm:py-5 ${i >= 4 ? 'max-md:hidden' : ''} ${i >= 3 ? 'max-md:[@media(max-height:700px)]:hidden' : ''}`}>
            <span className="w-8 font-serif text-[2rem] leading-none text-cream/35 tabular-nums">{i + 1}</span>
            <div className="w-14 shrink-0 overflow-hidden">
              <Cover uid={`pop-${w.id}`} spec={w.cover} bare label="" className="transition-transform duration-500 group-hover:scale-110" />
            </div>
            <div className="min-w-0 flex-1">
              <Link to={`/work/${w.id}`} className="block truncate font-serif text-[1.2rem] after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-4">
                {l(w.title)}
              </Link>
              <p className="truncate text-[0.8rem] text-cream/55">
                {l(authorById(w.authorId)?.name)} <span className="opacity-40">/</span> {w.plays > 0 ? <>{formatPlays(w.plays, lang)} {t.home.plays}</> : formatDuration(w.durationMin, t)}
              </p>
            </div>
            <div className="relative z-10">
              <PlayControl work={w} size="sm" />
            </div>
          </li>
        ))}
      </ol>
    </Reveal>
  );
}

export default function HomePage() {
  const { t, l } = useI18n();
  const lib = useLibrary();
  useMeta(t.meta.home.title, t.meta.home.description);
  const editors = works.filter((w) => w.editorsChoice);
  const newest = [...works].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 4);
  const hasContinue = inProgress(lib.positions).length > 0;
  // full-screen "slides": snap scrolling only while the home page is open
  useEffect(() => {
    document.documentElement.classList.add('home-snap');
    return () => document.documentElement.classList.remove('home-snap');
  }, []);

  const sections: Record<HomeSectionId, ReactNode> = {
    editors: editors.length > 0 && (
      <Reveal key="editors" className="screen light mt-24 py-20 sm:py-28">
        <div className="wrap w-full">
          <SectionHeader light title={t.home.editors} sub={t.home.editorsSub} to="/catalog" linkLabel={t.home.seeAll} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
            <div className="hidden lg:block lg:[&_a:first-child]:max-w-[calc((100svh-var(--bottom-h,0px)-19rem)*0.75)]">
              <AudiobookCard work={editors[0]} light />
            </div>
            {/* phone: the featured book as a compact card */}
            <div className="flex items-end gap-5 lg:hidden">
              <Link to={`/work/${editors[0].id}`} className="w-[34%] max-w-[min(180px,calc((100svh-var(--bottom-h,0px)-26rem)*0.75))] shrink-0" aria-label={l(editors[0].title)}>
                <Cover uid={`edm-${editors[0].id}`} spec={editors[0].cover} title={editors[0].coverTitle} subtitle={l(authorById(editors[0].authorId)?.name)} />
              </Link>
              <div className="min-w-0 pb-1">
                <Link to={`/work/${editors[0].id}`} className="block font-serif text-[1.6rem] leading-tight">{l(editors[0].title)}</Link>
                <p className="mt-1 text-[0.85rem] text-ink/60">{l(authorById(editors[0].authorId)?.name)}</p>
                <div className="mt-4"><PlayControl work={editors[0]} light /></div>
              </div>
            </div>
            {editors.length > 1 && (
              <ol className="self-end">
                {editors.slice(1, 5).map((w, i) => (
                  <li key={w.id} className={`group relative flex items-center gap-4 border-t border-ink/15 py-3 lg:py-4 ${i >= 2 ? 'max-lg:hidden' : ''} ${i >= 1 ? 'max-lg:[@media(max-height:700px)]:hidden' : ''}`}>
                    <div className="w-12 shrink-0 overflow-hidden">
                      <Cover uid={`ed-${w.id}`} spec={w.cover} bare label="" className="transition-transform duration-500 group-hover:scale-110" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/work/${w.id}`} className="block truncate font-serif text-[1.15rem] after:absolute after:inset-0 after:content-[''] hover:underline hover:underline-offset-4">
                        {l(w.title)}
                      </Link>
                      <p className="truncate text-[0.8rem] text-ink/55">{l(authorById(w.authorId)?.name)}</p>
                    </div>
                    <div className="relative z-10">
                      <PlayControl work={w} size="sm" light />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </Reveal>
    ),
    popular: <Popular key="popular" />,
    categories: (
      <Reveal key="categories" className="screen wrap mt-28">
        <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-[1fr_2.4fr] lg:gap-16">
        <div>
          <h2 className="section-title">{t.home.categories}</h2>
          <p className="mt-3 hidden max-w-xs text-cream/60 sm:block">{t.catalog.intro.split('.')[0]}.</p>
        </div>
        <div className="home-cats grid grid-cols-2 gap-x-4 sm:gap-x-10 xl:grid-cols-3 max-sm:[&_a]:gap-3 max-sm:[&_a]:py-3 max-sm:[&_a>div]:w-9 max-sm:[&_a>span:nth-child(2)]:text-[0.98rem] max-sm:[&_a>span:nth-child(2)]:leading-tight">
          {getHomeCategories().map((c) => (
            <CategoryCard key={c.id} tile={c} />
          ))}
        </div>
        </div>
      </Reveal>
    ),
    moods: (
      <Reveal key="moods" className="screen mt-28">
        <div className="wrap">
          <SectionHeader title={t.home.moods} sub={t.home.moodsSub} to="/discover" linkLabel={t.nav.discover} />
        </div>
        <div className="wrap">
          <div className="scroll-row">
            {moodCollections.map((c, i) => (
              <Link
                key={c.id}
                to={`/collections/${c.id}`}
                className={`group relative flex min-h-[min(360px,calc(100svh-var(--bottom-h,0px)-15rem))] w-[72vw] shrink-0 snap-start flex-col justify-between overflow-hidden p-6 sm:w-[300px] ${['bg-graphite', 'bg-red', 'bg-cream text-ink', 'bg-graphite', 'bg-paper text-ink'][i % 5]}`}
              >
                <div className="absolute right-6 top-6 w-24 transition-transform duration-700 group-hover:-translate-y-1 group-hover:rotate-3">
                  <Cover uid={`mood-${c.id}`} spec={c.cover} bare label="" />
                </div>
                <span className="relative text-sm tabular-nums opacity-60">{c.workIds.length}</span>
                <div className="relative">
                  <h3 className="font-serif text-[2rem] leading-[1.05]">{l(c.title)}</h3>
                  <p className="mt-2 text-sm opacity-70">{l(c.description)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </Reveal>
    ),
    new: (
      <Reveal key="new" className="screen wrap mt-28">
        <SectionHeader title={t.home.newest} sub={t.home.newestSub} to="/catalog?sort=new" linkLabel={t.home.seeAll} />
        {/* on large screens the cards shrink so the whole row fits one screen */}
        <div className="home-new grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 max-lg:max-w-[calc((100svh-var(--bottom-h,0px)-17rem)*1.5+1.25rem)] lg:max-w-[calc((100svh-var(--bottom-h,0px)-21rem)*3+6rem)] lg:grid-cols-4">
          {newest.map((w, i) => (
            <div key={w.id} className={i >= 2 ? 'max-lg:hidden' : ''}>
              <AudioCard work={w} />
            </div>
          ))}
        </div>
      </Reveal>
    ),
    continue: hasContinue && (
      <Reveal key="continue" className="screen wrap mt-28">
        <SectionHeader title={t.home.continue} sub={t.home.continueSub} to="/library" linkLabel={t.nav.library} />
        <ContinueList limit={4} />
      </Reveal>
    ),
  };

  return (
    <>
      {works.length > 0 && <Hero />}
      {home.sections.filter((x) => x.visible).map((x) => sections[x.id])}
    </>
  );
}
