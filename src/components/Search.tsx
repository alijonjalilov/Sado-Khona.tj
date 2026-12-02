import { useEffect, useMemo, useRef, useState } from 'react';
import { LuClock, LuSearch, LuX } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { useUi } from '../context/UiContext';
import { authorById } from '../data/authors';
import { fill } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { popularQueries, search, type SearchResults } from '../lib/search';
import { Cover } from './Cover';

/** Results list shared by the overlay and the search page. */
export function SearchResultsView({ q, res, onPick, compact }: { q: string; res: SearchResults; onPick?: () => void; compact?: boolean }) {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const pick = () => {
    lib.pushSearch(q);
    onPick?.();
  };
  if (!res.total) return <p className="py-8 font-serif text-lg text-cream/70">{fill(t.search.none, { q })}</p>;
  const works = compact ? res.works.slice(0, 6) : res.works;
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.6fr_1fr]">
      {works.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm text-cream/45">{t.search.works} <span className="tabular-nums">({res.works.length})</span></h3>
          <ul>
            {works.map((w) => (
              <li key={w.id}>
                <Link to={`/work/${w.id}`} onClick={pick} className="group flex items-center gap-4 border-t border-cream/10 py-3">
                  <div className="w-11 shrink-0">
                    <Cover uid={`s-${w.id}`} spec={w.cover} bare label="" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-serif text-[1.1rem] group-hover:underline group-hover:underline-offset-4">{l(w.title)}</p>
                    <p className="truncate text-[0.8rem] text-cream/55">
                      {l(authorById(w.authorId)?.name)} <span className="opacity-40">/</span> {t.types[w.type]}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="space-y-8">
        {res.authors.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm text-cream/45">{t.search.authors}</h3>
            <ul className="space-y-2">
              {res.authors.map((a) => (
                <li key={a.id}>
                  <Link to={`/search?q=${encodeURIComponent(l(a.name))}`} onClick={pick} className="font-serif text-lg hover:underline hover:underline-offset-4">
                    {l(a.name)} <span className="font-sans text-sm text-cream/45">{a.years}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {res.categories.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm text-cream/45">{t.search.categories}</h3>
            <div className="flex flex-wrap gap-2">
              {res.categories.map((c) => (
                <Link key={c} to={`/catalog?cat=${c}`} onClick={pick} className="chip">
                  {t.categories[c]}
                </Link>
              ))}
            </div>
          </section>
        )}
        {res.collections.length > 0 && (
          <section>
            <h3 className="mb-3 text-sm text-cream/45">{t.search.collections}</h3>
            <ul className="space-y-2">
              {res.collections.map((c) => (
                <li key={c.id}>
                  <Link to={`/collections/${c.id}`} onClick={pick} className="font-serif text-lg hover:underline hover:underline-offset-4">
                    {l(c.title)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export function Suggestions({ onChoose }: { onChoose: (q: string) => void }) {
  const { t, lang } = useI18n();
  const lib = useLibrary();
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
      <section>
        <h3 className="mb-4 text-sm text-cream/45">{t.search.popular}</h3>
        <div className="flex flex-wrap gap-2">
          {popularQueries[lang].map((q) => (
            <button key={q} type="button" className="chip" onClick={() => onChoose(q)}>
              {q}
            </button>
          ))}
        </div>
      </section>
      {lib.searches.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm text-cream/45">{t.search.history}</h3>
            <button type="button" onClick={lib.clearSearches} className="text-sm text-cream/50 hover:text-cream">
              {t.search.clear}
            </button>
          </div>
          <ul className="space-y-1">
            {lib.searches.map((q) => (
              <li key={q}>
                <button type="button" onClick={() => onChoose(q)} className="flex items-center gap-3 py-1.5 text-[0.95rem] text-cream/80 hover:text-cream">
                  <LuClock size={15} className="opacity-50" /> {q}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Full-screen search panel opened from the header icon or Ctrl/⌘ K. */
export function SearchOverlay() {
  const { t } = useI18n();
  const { searchOpen, closeSearch } = useUi();
  const lib = useLibrary();
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const res = useMemo(() => search(q), [q]);

  useEffect(() => {
    if (!searchOpen) {
      setQ('');
      return;
    }
    setTimeout(() => input.current?.focus(), 30);
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeSearch();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen, closeSearch]);

  if (!searchOpen) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={t.search.title} className="fixed inset-0 z-[70] animate-fade overflow-y-auto bg-ink/97 backdrop-blur-sm">
      <div className="wrap pb-32 pt-5 sm:pt-10">
        <div className="flex items-center justify-end">
          <button type="button" onClick={closeSearch} aria-label={t.nav.close} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-cream/10">
            <LuX size={22} />
          </button>
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (!q.trim()) return;
            lib.pushSearch(q);
            closeSearch();
            navigate(`/search?q=${encodeURIComponent(q.trim())}`);
          }}
          className="mx-auto mt-4 max-w-4xl"
        >
          <label className="flex items-center gap-4 border-b border-cream/30 pb-4 focus-within:border-cream">
            <LuSearch size={26} className="shrink-0 opacity-60" />
            <span className="sr-only">{t.search.title}</span>
            <input
              ref={input}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.search.placeholder}
              className="w-full bg-transparent font-serif text-[1.7rem] outline-none placeholder:text-cream/30 sm:text-[2.6rem]"
              autoComplete="off"
              enterKeyHint="search"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} aria-label={t.search.clear} className="opacity-60 hover:opacity-100">
                <LuX size={20} />
              </button>
            )}
          </label>
          <p className="mt-3 hidden text-[0.78rem] text-cream/40 sm:block">{t.search.hint}</p>
        </form>
        <div className="mx-auto mt-10 max-w-4xl">
          {q.trim() ? (
            <>
              <SearchResultsView q={q} res={res} onPick={closeSearch} compact />
              {res.works.length > 6 && (
                <Link to={`/search?q=${encodeURIComponent(q)}`} onClick={closeSearch} className="btn-ghost mt-8">
                  {t.search.all}
                </Link>
              )}
            </>
          ) : (
            <Suggestions onChoose={setQ} />
          )}
        </div>
      </div>
    </div>
  );
}
