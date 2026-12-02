import { useMemo } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import { AudioCard } from '../components/AudioCard';
import { EmptyState } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { allCategories } from '../data/collections';
import type { ContentType, MoodId, WorkLanguage } from '../data/types';
import { works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { applyFilters, type DurationBucket, readFilters, type SortKey } from '../lib/filters';
import { setQuery, useLocation } from '../lib/router';

function ChipRow<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_1fr] sm:items-center">
      <p className="text-sm text-cream/45">{label}</p>
      <div className="scroll-row -mx-5 gap-2 px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className="chip shrink-0">
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CatalogPage() {
  const { t } = useI18n();
  const { query } = useLocation();
  useMeta(t.meta.catalog.title, t.meta.catalog.description);
  const f = readFilters(query);
  const list = useMemo(() => applyFilters(works, f), [query.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = f.q || f.type !== 'all' || f.cat !== 'all' || f.dur !== 'any' || f.lang !== 'all' || f.mood !== 'all';
  const cats = allCategories.filter((c) => works.some((w) => w.category === c));
  const reset = () => setQuery({ q: null, type: null, cat: null, dur: null, rec: null, mood: null });

  return (
    <div className="wrap pt-28 sm:pt-32">
      <header className="grid grid-cols-1 gap-6 border-b border-cream/15 pb-10 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.catalog.title}</h1>
        <p className="lede max-w-lg text-cream/70">{t.catalog.intro}</p>
      </header>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t.catalog.searchPlaceholder}</span>
          <LuSearch size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="search"
            value={f.q}
            onChange={(e) => setQuery({ q: e.target.value })}
            placeholder={t.catalog.searchPlaceholder}
            className="field pl-11"
          />
        </label>
        <label className="flex items-center gap-3 text-sm">
          <span className="text-cream/45">{t.catalog.sort}</span>
          <select
            value={f.sort}
            onChange={(e) => setQuery({ sort: e.target.value === 'popular' ? null : e.target.value })}
            className="h-11 rounded-full border border-cream/20 bg-ink px-4 text-cream outline-none focus:border-cream/60"
          >
            {([['popular', t.catalog.sortPopular], ['new', t.catalog.sortNew], ['rating', t.catalog.sortRating], ['short', t.catalog.sortShort]] as [SortKey, string][]).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-8 space-y-4">
        <ChipRow<ContentType | 'all'>
          label={t.catalog.type}
          value={f.type}
          onChange={(v) => setQuery({ type: v === 'all' ? null : v })}
          options={[['all', t.common.all], ['audiobook', t.typesPlural.audiobook], ['podcast', t.typesPlural.podcast], ['lecture', t.typesPlural.lecture], ['story', t.typesPlural.story]]}
        />
        <ChipRow
          label={t.catalog.category}
          value={f.cat}
          onChange={(v) => setQuery({ cat: v === 'all' ? null : v })}
          options={[['all', t.common.all], ...cats.map((c) => [c, t.categories[c]] as [typeof c, string])]}
        />
        <ChipRow<DurationBucket>
          label={t.catalog.duration}
          value={f.dur}
          onChange={(v) => setQuery({ dur: v === 'any' ? null : v })}
          options={[['any', t.catalog.durAny], ['short', t.catalog.durShort], ['medium', t.catalog.durMedium], ['long', t.catalog.durLong]]}
        />
        <ChipRow<WorkLanguage | 'all'>
          label={t.catalog.language}
          value={f.lang}
          onChange={(v) => setQuery({ rec: v === 'all' ? null : v })}
          options={[['all', t.common.all], ['tg', t.workLang.tg], ['ru', t.workLang.ru]]}
        />
        {f.mood !== 'all' && (
          <ChipRow<MoodId | 'all'>
            label={t.catalog.mood}
            value={f.mood}
            onChange={(v) => setQuery({ mood: v === 'all' ? null : v })}
            options={[['all', t.common.all], [f.mood, t.moods[f.mood]]]}
          />
        )}
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-cream/15 pt-5">
        <p className="text-sm text-cream/60" aria-live="polite">
          {t.catalog.results}: <span className="tabular-nums text-cream">{list.length}</span>
        </p>
        {active && (
          <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-sm text-cream/60 hover:text-cream">
            <LuX size={15} /> {t.catalog.reset}
          </button>
        )}
      </div>

      {list.length ? (
        <div key={query.toString()} className="mt-8 grid animate-fade grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-4">
          {list.map((w) => (
            <AudioCard key={w.id} work={w} />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState text={t.catalog.empty} action={<button type="button" className="btn-ghost" onClick={reset}>{t.catalog.reset}</button>} />
        </div>
      )}
    </div>
  );
}
