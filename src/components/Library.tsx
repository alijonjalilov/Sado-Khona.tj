import { useState } from 'react';
import { LuDownload, LuTrash2, LuX } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { authorById } from '../data/authors';
import { workById } from '../data/works';
import { Link, setQuery } from '../lib/router';
import { AudioCard } from './AudioCard';
import { ContinueList, inProgress } from './ContinueList';
import { Cover } from './Cover';
import { EmptyState, PlayControl } from './ui';

export type LibraryTab = 'continue' | 'favorites' | 'history' | 'playlists' | 'downloads';
export const LIBRARY_TABS: LibraryTab[] = ['continue', 'favorites', 'history', 'playlists', 'downloads'];

function useDate() {
  const { lang } = useI18n();
  const fmt = new Intl.DateTimeFormat(lang === 'tg' ? 'ru' : lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return (ms: number) => fmt.format(new Date(ms));
}

const toCatalog = (label: string) => <Link to="/catalog" className="btn-ghost">{label}</Link>;

function Favorites() {
  const { t } = useI18n();
  const lib = useLibrary();
  const list = lib.favorites.map(workById).filter((w) => !!w);
  if (!list.length) return <EmptyState text={t.library.emptyFavorites} action={toCatalog(t.nav.catalog)} />;
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3 xl:grid-cols-4">
      {list.map((w) => (
        <AudioCard key={w.id} work={w} />
      ))}
    </div>
  );
}

function History() {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const date = useDate();
  if (!lib.history.length) return <EmptyState text={t.library.emptyHistory} action={toCatalog(t.nav.catalog)} />;
  return (
    <>
      <div className="mb-4 flex justify-end">
        <button type="button" onClick={lib.clearHistory} className="inline-flex items-center gap-1.5 text-sm text-cream/55 hover:text-cream">
          <LuTrash2 size={14} /> {t.library.clearHistory}
        </button>
      </div>
      <ul>
        {lib.history.map((h) => {
          const w = workById(h.workId);
          if (!w) return null;
          return (
            <li key={`${h.workId}-${h.chapterIndex}-${h.at}`} className="flex items-center gap-4 border-t border-cream/15 py-3.5">
              <div className="w-10 shrink-0">
                <Cover uid={`h-${h.workId}-${h.at}`} spec={w.cover} bare label="" />
              </div>
              <div className="min-w-0 flex-1">
                <Link to={`/work/${w.id}`} className="block truncate font-serif text-[1.08rem] hover:underline hover:underline-offset-4">
                  {l(w.title)}
                </Link>
                <p className="truncate text-[0.78rem] text-cream/50">{l(w.chapters[h.chapterIndex]?.title)}</p>
              </div>
              <time className="hidden text-[0.78rem] tabular-nums text-cream/45 sm:block">{date(h.at)}</time>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Playlists() {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const [name, setName] = useState('');
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          lib.createPlaylist(name);
          setName('');
        }}
        className="flex max-w-lg gap-3"
      >
        <label className="flex-1">
          <span className="sr-only">{t.library.namePlaceholder}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.library.namePlaceholder} className="field" />
        </label>
        <button type="submit" className="btn-primary">{t.library.create}</button>
      </form>
      {!lib.playlists.length ? (
        <div className="mt-8"><EmptyState text={t.library.emptyPlaylists} /></div>
      ) : (
        <div className="mt-10 space-y-12">
          {lib.playlists.map((p) => (
            <section key={p.id} className="border-t border-cream/15 pt-5">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-[1.6rem]">{p.name}</h3>
                <button type="button" onClick={() => lib.deletePlaylist(p.id)} className="inline-flex items-center gap-1.5 text-sm text-cream/50 hover:text-cream">
                  <LuTrash2 size={14} /> {t.library.delete}
                </button>
              </div>
              {p.workIds.length ? (
                <ul className="mt-4">
                  {p.workIds.map((id) => {
                    const w = workById(id);
                    if (!w) return null;
                    return (
                      <li key={id} className="flex items-center gap-4 py-2.5">
                        <div className="w-10 shrink-0"><Cover uid={`pl-${p.id}-${id}`} spec={w.cover} bare label="" /></div>
                        <div className="min-w-0 flex-1">
                          <Link to={`/work/${id}`} className="block truncate font-serif text-[1.05rem] hover:underline hover:underline-offset-4">{l(w.title)}</Link>
                          <p className="truncate text-[0.78rem] text-cream/50">{l(authorById(w.authorId)?.name)}</p>
                        </div>
                        <PlayControl work={w} size="sm" />
                        <button type="button" onClick={() => lib.togglePlaylistItem(p.id, id)} aria-label={t.library.remove} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-cream/50 hover:bg-cream/10 hover:text-cream">
                          <LuX size={15} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-cream/50">{t.library.emptyPlaylists}</p>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Downloads() {
  const { t, l } = useI18n();
  const lib = useLibrary();
  const date = useDate();
  if (!lib.downloads.length) return <EmptyState text={t.library.emptyDownloads} />;
  return (
    <ul>
      {lib.downloads.map((d) => {
        const w = workById(d.workId);
        const ch = w?.chapters[d.chapterIndex];
        if (!w || !ch?.audio) return null;
        return (
          <li key={`${d.workId}-${d.chapterIndex}`} className="flex items-center gap-4 border-t border-cream/15 py-3.5">
            <div className="w-10 shrink-0"><Cover uid={`dl-${d.workId}-${d.chapterIndex}`} spec={w.cover} bare label="" /></div>
            <div className="min-w-0 flex-1">
              <Link to={`/work/${w.id}`} className="block truncate font-serif text-[1.05rem] hover:underline hover:underline-offset-4">{l(w.title)}</Link>
              <p className="truncate text-[0.78rem] text-cream/50">{l(ch.title)} {w.audioStatus === 'demo' && <><span className="opacity-40">/</span> {t.common.demo}</>} <span className="opacity-40">/</span> {date(d.at)}</p>
            </div>
            <a href={ch.audio} download className="inline-flex h-9 w-9 items-center justify-center rounded-full text-cream/60 hover:bg-cream/10 hover:text-cream" aria-label={t.work.download}>
              <LuDownload size={16} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Personal library with five tabs (state in the URL: ?tab=…). */
export function Library({ tab }: { tab: LibraryTab }) {
  const { t } = useI18n();
  const lib = useLibrary();
  const counts: Record<LibraryTab, number> = {
    continue: inProgress(lib.positions).length,
    favorites: lib.favorites.length,
    history: lib.history.length,
    playlists: lib.playlists.length,
    downloads: lib.downloads.length,
  };
  return (
    <>
      <div className="scroll-row -mx-5 gap-2 border-b border-cream/15 px-5 sm:mx-0 sm:gap-6 sm:px-0" role="tablist">
        {LIBRARY_TABS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setQuery({ tab: k === 'continue' ? null : k })}
            className={`-mb-px shrink-0 border-b-2 pb-3 text-[0.95rem] transition-colors ${tab === k ? 'border-red-soft text-cream' : 'border-transparent text-cream/50 hover:text-cream'}`}
          >
            {t.library.tabs[k]}
            {counts[k] > 0 && <span className="ml-1.5 tabular-nums text-cream/40">{counts[k]}</span>}
          </button>
        ))}
      </div>
      <div key={tab} role="tabpanel" className="mt-10 animate-fade">
        {tab === 'continue' && (counts.continue ? <ContinueList /> : <EmptyState text={t.library.emptyContinue} action={toCatalog(t.nav.catalog)} />)}
        {tab === 'favorites' && <Favorites />}
        {tab === 'history' && <History />}
        {tab === 'playlists' && <Playlists />}
        {tab === 'downloads' && <Downloads />}
      </div>
    </>
  );
}
