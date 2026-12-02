import { useEffect, useMemo, useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { SearchResultsView, Suggestions } from '../components/Search';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { useMeta } from '../hooks/useMeta';
import { setQuery, useLocation } from '../lib/router';
import { search } from '../lib/search';

export default function SearchPage() {
  const { t } = useI18n();
  const lib = useLibrary();
  const { query } = useLocation();
  useMeta(t.meta.search.title, t.meta.search.description);
  const urlQ = query.get('q') ?? '';
  const [q, setQ] = useState(urlQ);
  useEffect(() => setQ(urlQ), [urlQ]);
  const res = useMemo(() => search(q), [q]);

  return (
    <div className="wrap pt-28 sm:pt-32">
      <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.search.title}</h1>
      <p className="lede mt-4 max-w-xl text-cream/70">{t.search.intro}</p>
      <form
        role="search"
        className="mt-10"
        onSubmit={(e) => {
          e.preventDefault();
          lib.pushSearch(q);
        }}
      >
        <label className="flex items-center gap-4 border-b border-cream/30 pb-4 focus-within:border-cream">
          <LuSearch size={24} className="shrink-0 opacity-60" />
          <span className="sr-only">{t.search.title}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setQuery({ q: e.target.value });
            }}
            placeholder={t.search.placeholder}
            className="w-full bg-transparent font-serif text-[1.6rem] outline-none placeholder:text-cream/30 sm:text-[2.2rem]"
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
      </form>
      <div className="mt-12">
        {q.trim() ? (
          <>
            <p className="mb-6 text-sm text-cream/50" aria-live="polite">
              {t.search.results}: <span className="tabular-nums text-cream">{res.total}</span>
            </p>
            <SearchResultsView q={q} res={res} />
          </>
        ) : (
          <Suggestions onChoose={(v) => { setQ(v); setQuery({ q: v }); }} />
        )}
      </div>
    </div>
  );
}
