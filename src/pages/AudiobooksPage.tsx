import { AudiobookCard } from '../components/AudiobookCard';
import { AudioCard } from '../components/AudioCard';
import { Reveal } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import type { CategoryId } from '../data/types';
import { works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { Link } from '../lib/router';

export default function AudiobooksPage() {
  const { t } = useI18n();
  useMeta(t.meta.audiobooks.title, t.meta.audiobooks.description);
  const books = works.filter((w) => w.type === 'audiobook');
  const featured = books.find((w) => w.editorsChoice) ?? books[0];
  const shelves: CategoryId[] = ['literature', 'poetry', 'philosophy', 'history'];

  return (
    <>
      <div className="wrap pt-28 sm:pt-32">
        <header className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.audiobooks.title}</h1>
          <div>
            <p className="lede max-w-lg text-cream/70">{t.audiobooks.intro}</p>
            <p className="mt-4 text-sm text-cream/45 tabular-nums">{books.length}</p>
          </div>
        </header>
      </div>

      <section className="light mt-14 py-16 sm:py-24">
        <div className="wrap">
          <p className="mb-8 font-serif text-xl italic text-red">{t.audiobooks.featured}</p>
          {featured && <AudiobookCard work={featured} light />}
        </div>
      </section>

      <div className="wrap">
        {shelves.map((cat) => {
          const list = books.filter((b) => b.category === cat);
          if (!list.length) return null;
          return (
            <Reveal key={cat} className="mt-20">
              <div className="mb-8 flex items-baseline justify-between border-b border-cream/15 pb-4">
                <h2 className="font-serif text-[1.8rem] sm:text-[2.2rem]">{t.categories[cat]}</h2>
                <Link to={`/catalog?type=audiobook&cat=${cat}`} className="text-sm text-cream/60 underline decoration-cream/30 underline-offset-[6px] hover:text-cream">
                  {t.home.seeAll}
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-4">
                {list.map((w) => (
                  <AudioCard key={w.id} work={w} />
                ))}
              </div>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}
