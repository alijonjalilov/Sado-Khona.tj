import { HeroArt } from '../components/HeroArt';
import { Reveal } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { works } from '../data/works';
import { languages } from '../locales';
import { useMeta } from '../hooks/useMeta';
import { Link } from '../lib/router';

export default function AboutPage() {
  const { t } = useI18n();
  useMeta(t.meta.about.title, t.meta.about.description);
  const hours = Math.round(works.reduce((s, w) => s + w.durationMin, 0) / 60);
  const stats: [number, string][] = [
    [works.length, t.about.stats.works],
    [languages.length, t.about.stats.languages],
    [hours, t.about.stats.hours],
  ];
  return (
    <>
      <div className="wrap grid grid-cols-1 gap-12 pt-28 sm:pt-32 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
        <div>
          <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.about.title}</h1>
          <p className="mt-8 max-w-2xl font-serif text-[1.6rem] leading-snug sm:text-[2rem]">{t.about.lede}</p>
          <div className="mt-10 max-w-[62ch] space-y-5 font-serif text-[1.15rem] leading-[1.75] text-cream/75">
            <p>{t.about.p1}</p>
            <p>{t.about.p2}</p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[380px] lg:pt-10">
          <HeroArt label={t.hero.imageAlt} className="w-full" />
          <p className="mt-4 text-center text-sm text-cream/45">{t.about.domain}</p>
        </div>
      </div>

      <Reveal className="wrap mt-24 grid grid-cols-1 gap-10 border-t border-cream/15 pt-10 sm:grid-cols-3">
        {stats.map(([n, label]) => (
          <div key={label}>
            <p className="font-serif text-[4rem] leading-none tabular-nums">{n}</p>
            <p className="mt-2 text-cream/55">{label}</p>
          </div>
        ))}
      </Reveal>

      <Reveal className="light mt-24 py-20">
        <div className="wrap grid grid-cols-1 gap-12 lg:grid-cols-[1fr_2fr]">
          <h2 className="section-title">{t.about.principlesTitle}</h2>
          <div className="space-y-0">
            {t.about.principles.map(([title, text]) => (
              <div key={title} className="grid grid-cols-1 gap-2 border-t border-ink/15 py-6 sm:grid-cols-[1fr_1.4fr] sm:gap-8">
                <h3 className="font-serif text-[1.4rem] leading-snug">{title}</h3>
                <p className="text-ink/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal className="wrap mt-24">
        <div className="max-w-3xl border-l-2 border-red-soft pl-6">
          <h2 className="font-serif text-[1.8rem]">{t.about.demoTitle}</h2>
          <p className="mt-4 leading-relaxed text-cream/70">{t.about.demoText}</p>
          <Link to="/catalog" className="btn-ghost mt-8">{t.nav.catalog}</Link>
        </div>
      </Reveal>
    </>
  );
}
