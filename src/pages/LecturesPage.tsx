import { AudioCard } from '../components/AudioCard';
import { Cover } from '../components/Cover';
import { PlayControl, Reveal } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { isPlayable, works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { formatDuration } from '../lib/format';
import { Link } from '../lib/router';

export default function LecturesPage() {
  const { t, l } = useI18n();
  const player = usePlayer();
  useMeta(t.meta.lectures.title, t.meta.lectures.description);
  const lectures = works.filter((w) => w.type === 'lecture');
  const stories = works.filter((w) => w.type === 'story');

  return (
    <>
      <div className="wrap pt-28 sm:pt-32">
        <header className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <h1 className="display text-[clamp(2.8rem,7vw,6rem)]">{t.lectures.title}</h1>
          <p className="lede max-w-lg text-cream/70">{t.lectures.intro}</p>
        </header>

        <section className="mt-16">
          <h2 className="mb-6 font-serif text-[1.8rem] sm:text-[2.2rem]">{t.lectures.courses}</h2>
          <div className="space-y-0">
            {lectures.map((w) => (
              <Reveal as="div" key={w.id} className="grid grid-cols-1 gap-6 border-t border-cream/15 py-8 md:grid-cols-[140px_1fr_auto] md:items-start md:gap-10">
                <Link to={`/work/${w.id}`} className="w-28 md:w-full" aria-label={l(w.title)}>
                  <Cover uid={`lec-${w.id}`} spec={w.cover} bare label="" />
                </Link>
                <div>
                  <p className="text-[0.8rem] text-cream/50">
                    {t.categories[w.category]} <span className="opacity-40">/</span> {t.workLang[w.language]} <span className="opacity-40">/</span> {formatDuration(w.durationMin, t)}
                  </p>
                  <h3 className="mt-1.5 font-serif text-[1.6rem] leading-tight sm:text-[2rem]">
                    <Link to={`/work/${w.id}`} className="hover:underline hover:decoration-1 hover:underline-offset-[6px]">
                      {l(w.title)}
                    </Link>
                  </h3>
                  <p className="mt-3 max-w-xl text-cream/70">{l(w.short)}</p>
                  {/* Syllabus — a real sequence, so numbered */}
                  <ol className="mt-5 flex flex-wrap gap-2">
                    {w.chapters.map((c, i) => (
                      <li key={c.id}>
                        {isPlayable(w) ? (
                          <button type="button" onClick={() => player.play(w, i, 0)} className="chip h-8 px-3 text-[0.8rem]">
                            <span className="mr-1.5 tabular-nums opacity-50">{i + 1}</span>
                            {l(c.title)}
                          </button>
                        ) : (
                          <span className="inline-flex h-8 items-center rounded-full border border-cream/10 px-3 text-[0.8rem] text-cream/50">
                            <span className="mr-1.5 tabular-nums opacity-60">{i + 1}</span>
                            {l(c.title)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
                <PlayControl work={w} />
              </Reveal>
            ))}
          </div>
        </section>
      </div>

      <section className="light mt-20 py-20">
        <div className="wrap">
          <h2 className="mb-10 font-serif text-[1.8rem] sm:text-[2.4rem]">{t.lectures.stories}</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
            {stories.map((w) => (
              <AudioCard key={w.id} work={w} light />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
