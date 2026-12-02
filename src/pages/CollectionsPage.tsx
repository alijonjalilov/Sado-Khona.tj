import { AudioCard } from '../components/AudioCard';
import { CollectionCard } from '../components/Collection';
import { Cover } from '../components/Cover';
import { EmptyState, Reveal } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { collectionById, curatedCollections, moodCollections } from '../data/collections';
import { workById } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { Link } from '../lib/router';

export function CollectionsPage() {
  const { t } = useI18n();
  useMeta(t.meta.collections.title, t.meta.collections.description);
  return (
    <div className="wrap pt-28 sm:pt-32">
      <header className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.collections.title}</h1>
        <p className="lede max-w-lg text-cream/70">{t.collections.intro}</p>
      </header>
      <section className="mt-16">
        <h2 className="mb-8 border-b border-cream/15 pb-4 font-serif text-[1.8rem]">{t.collections.curated}</h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2">
          {curatedCollections.slice(0, 2).map((c) => (
            <CollectionCard key={c.id} collection={c} large />
          ))}
        </div>
        <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {curatedCollections.slice(2).map((c) => (
            <CollectionCard key={c.id} collection={c} />
          ))}
        </div>
      </section>
      <Reveal className="mt-24">
        <h2 className="mb-8 border-b border-cream/15 pb-4 font-serif text-[1.8rem]">{t.collections.moods}</h2>
        <div className="grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {moodCollections.map((c) => (
            <CollectionCard key={c.id} collection={c} />
          ))}
        </div>
      </Reveal>
    </div>
  );
}

export function CollectionDetailPage({ id }: { id: string }) {
  const { t, l } = useI18n();
  const c = collectionById(id);
  useMeta(c ? `${l(c.title)} — SADO-KHONA` : t.meta.collections.title, c ? l(c.description) : t.meta.collections.description);
  if (!c)
    return (
      <div className="wrap pt-32">
        <EmptyState text={t.collections.notFound} action={<Link to="/collections" className="btn-ghost">{t.nav.collections}</Link>} />
      </div>
    );
  const list = c.workIds.map(workById).filter((w) => !!w);
  return (
    <div className="wrap pt-28 sm:pt-32">
      <Link to="/collections" className="text-sm text-cream/55 hover:text-cream">{t.nav.collections}</Link>
      <header className="mt-6 grid grid-cols-1 gap-8 border-b border-cream/15 pb-12 md:grid-cols-[1fr_220px] md:items-end">
        <div>
          <h1 className="display text-[clamp(2.6rem,7vw,5.5rem)]">{l(c.title)}</h1>
          <p className="lede mt-5 max-w-xl text-cream/70">{l(c.description)}</p>
          <p className="mt-4 text-sm text-cream/45 tabular-nums">
            {list.length} {t.collections.items}
          </p>
        </div>
        <div className="w-40 md:w-full">
          <Cover uid={`coll-${c.id}`} spec={c.cover} bare label={l(c.title)} />
        </div>
      </header>
      <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-4">
        {list.map((w) => (
          <AudioCard key={w.id} work={w} />
        ))}
      </div>
    </div>
  );
}
