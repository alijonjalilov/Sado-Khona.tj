import { Cover } from '../components/Cover';
import { PodcastCard } from '../components/PodcastCard';
import { FavoriteButton, PlayControl, SoundLine } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { authorById } from '../data/authors';
import { works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { formatDuration } from '../lib/format';
import { Link } from '../lib/router';

export default function PodcastsPage() {
  const { t, l } = useI18n();
  useMeta(t.meta.podcasts.title, t.meta.podcasts.description);
  const pods = works.filter((w) => w.type === 'podcast').sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const lead = pods.find((p) => p.editorsChoice) ?? pods[0];

  return (
    <div className="wrap pt-28 sm:pt-32">
      <header className="relative">
        <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.podcasts.title}</h1>
        <p className="lede mt-5 max-w-xl text-cream/70">{t.podcasts.intro}</p>
        <SoundLine className="mt-10 h-16 w-full text-red-soft/70" bars={120} seed={2} />
      </header>

      {/* Lead show */}
      <section className="mt-12 grid grid-cols-1 gap-8 bg-graphite p-6 sm:p-10 md:grid-cols-[260px_1fr] md:gap-12">
        <Link to={`/work/${lead.id}`} className="block" aria-label={l(lead.title)}>
          <Cover uid="pod-lead" spec={lead.cover} title={lead.coverTitle} subtitle={l(authorById(lead.authorId)?.name)} />
        </Link>
        <div className="flex flex-col justify-end">
          <p className="text-sm text-red-soft">{t.home.editors}</p>
          <h2 className="mt-2 font-serif text-[2.2rem] leading-tight sm:text-[3rem]">
            <Link to={`/work/${lead.id}`} className="hover:underline hover:decoration-1 hover:underline-offset-8">
              {l(lead.title)}
            </Link>
          </h2>
          <p className="mt-4 max-w-lg font-serif text-[1.1rem] leading-relaxed text-cream/75">{l(lead.about)}</p>
          <p className="mt-4 text-sm text-cream/50">
            {t.podcasts.episodes}: {lead.chapters.length} <span className="opacity-40">/</span> {formatDuration(lead.sessionMin, t)} <span className="opacity-40">/</span> {t.workLang[lead.language]}
          </p>
          <div className="mt-6 flex items-center gap-3">
            <PlayControl work={lead} size="lg" />
            <FavoriteButton work={lead} />
          </div>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="mb-2 text-sm text-cream/45">{t.podcasts.title} <span className="tabular-nums">({pods.length})</span></h2>
        {pods.map((p) => (
          <PodcastCard key={p.id} work={p} />
        ))}
      </section>
    </div>
  );
}
