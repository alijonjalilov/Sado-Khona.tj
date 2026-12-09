import { useEffect, useMemo, useRef, useState } from 'react';
import { LuCheck, LuChevronDown, LuSearch, LuX } from 'react-icons/lu';
import { AudioCard } from '../components/AudioCard';
import { EmptyState } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { allCategories } from '../data/collections';
import type { ContentType, MoodId, WorkLanguage } from '../data/types';
import { works } from '../data/works';
import { useMeta } from '../hooks/useMeta';
import { applyFilters, type DurationBucket, readFilters, type SortKey } from '../lib/filters';
import { setQuery, useLocation } from '../lib/router';

/** One filter as a compact button; its options open as a vertical list underneath. */
function FilterMenu<T extends string>({ label, value, all, options, onChange, align = 'left' }: {
  label: string; value: T; all: T; options: [T, string, number?][]; onChange: (v: T) => void; align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const current = options.find(([v]) => v === value);
  const set = value !== all;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.88rem] transition-colors ${set ? 'border-cream bg-cream text-ink' : 'border-cream/20 text-cream/80 hover:border-cream/50 hover:text-cream'}`}
      >
        {set && current ? current[1] : label}
        <LuChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''} ${set ? 'opacity-70' : 'opacity-50'}`} />
      </button>
      {open && (
        <div role="menu" aria-label={label} className={`absolute top-full z-30 mt-2 min-w-[14rem] overflow-hidden rounded-xl border border-cream/15 bg-graphite py-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.5)] ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <p className="px-4 pb-1.5 pt-1 text-[0.72rem] text-cream/40">{label}</p>
          {options.map(([v, l, n]) => (
            <button
              key={v}
              type="button"
              role="menuitemradio"
              aria-checked={value === v}
              onClick={() => {
                onChange(v);
                setOpen(false);
              }}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-[0.92rem] hover:bg-cream/10 ${value === v ? 'text-cream' : 'text-cream/75'}`}
            >
              <span className="flex-1">{l}</span>
              {n !== undefined && <span className="text-[0.75rem] tabular-nums text-cream/40">{n}</span>}
              {value === v ? <LuCheck size={15} className="text-red-soft" /> : <span className="w-[15px]" />}
            </button>
          ))}
        </div>
      )}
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
  const count = (fn: (w: (typeof works)[number]) => boolean) => works.filter(fn).length;
  const langs = (['tg', 'ru'] as WorkLanguage[]).filter((x) => works.some((w) => w.language === x));
  const reset = () => setQuery({ q: null, type: null, cat: null, dur: null, rec: null, mood: null });

  return (
    <div className="wrap pt-28 sm:pt-32">
      <header className="grid grid-cols-1 gap-6 border-b border-cream/15 pb-10 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.catalog.title}</h1>
        <p className="lede max-w-lg text-cream/70">{t.catalog.intro}</p>
      </header>

      <label className="relative mt-8 block">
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

      {/* filters: only names until opened; options with nothing in them are left out */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <FilterMenu<ContentType | 'all'>
          label={t.catalog.type}
          value={f.type}
          all="all"
          onChange={(v) => setQuery({ type: v === 'all' ? null : v })}
          options={[['all', t.common.all], ...(['audiobook', 'podcast', 'story'] as ContentType[]).filter((x) => count((w) => w.type === x)).map((x) => [x, t.typesPlural[x], count((w) => w.type === x)] as [ContentType, string, number])]}
        />
        <FilterMenu
          label={t.catalog.category}
          value={f.cat}
          all="all"
          onChange={(v) => setQuery({ cat: v === 'all' ? null : v })}
          options={[['all', t.common.all], ...cats.map((c) => [c, t.categories[c], count((w) => w.category === c)] as [typeof c, string, number])]}
        />
        <FilterMenu<DurationBucket>
          label={t.catalog.duration}
          value={f.dur}
          all="any"
          onChange={(v) => setQuery({ dur: v === 'any' ? null : v })}
          options={[['any', t.catalog.durAny], ['short', t.catalog.durShort], ['medium', t.catalog.durMedium], ['long', t.catalog.durLong]]}
        />
        {langs.length > 1 && (
          <FilterMenu<WorkLanguage | 'all'>
            label={t.catalog.language}
            value={f.lang}
            all="all"
            onChange={(v) => setQuery({ rec: v === 'all' ? null : v })}
            options={[['all', t.common.all], ...langs.map((x) => [x, t.workLang[x], count((w) => w.language === x)] as [WorkLanguage, string, number])]}
          />
        )}
        {f.mood !== 'all' && (
          <FilterMenu<MoodId | 'all'>
            label={t.catalog.mood}
            value={f.mood}
            all="all"
            onChange={(v) => setQuery({ mood: v === 'all' ? null : v })}
            options={[['all', t.common.all], [f.mood, t.moods[f.mood]]]}
          />
        )}
        <div className="ml-auto">
          <FilterMenu<SortKey>
            label={t.catalog.sort}
            value={f.sort}
            all="popular"
            align="right"
            onChange={(v) => setQuery({ sort: v === 'popular' ? null : v })}
            options={([['popular', t.catalog.sortPopular], ['new', t.catalog.sortNew], ['short', t.catalog.sortShort]] as [SortKey, string][])}
          />
        </div>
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
