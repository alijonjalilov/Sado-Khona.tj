import { LuDownload, LuInfo, LuLock, LuPause, LuPlay, LuShoppingBag, LuStar } from 'react-icons/lu';
import { AddToPlaylist } from '../components/AddToPlaylist';
import { AudioCard } from '../components/AudioCard';
import { GuestList } from '../components/GuestList';
import { pay } from '../data/pay';
import { chapterLocked, lastPurchase, openUntil, useAccount } from '../lib/account';
import { Cover } from '../components/Cover';
import { EmptyState, FavoriteButton, Reveal, WaveBars } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { authorById } from '../data/authors';
import { isPlayable, workById, works } from '../data/works';
import { listeningClosed, siteMessage } from '../data/site';
import { useMeta } from '../hooks/useMeta';
import { fill, formatDuration, formatTime } from '../lib/format';
import { Link } from '../lib/router';

export default function WorkPage({ id }: { id: string }) {
  const { t, l, lang } = useI18n();
  useAccount(); // re-render when the listener signs in or gets access
  const player = usePlayer();
  const lib = useLibrary();
  const work = workById(id);
  const author = work ? authorById(work.authorId) : undefined;
  useMeta(
    work ? `${l(work.title)} — ${l(author?.name)} — SADO-KHONA` : t.work.notFound,
    work ? l(work.short) : t.meta.catalog.description,
  );

  if (!work)
    return (
      <div className="wrap pt-32">
        <EmptyState text={t.work.notFound} action={<Link to="/catalog" className="btn-ghost">{t.nav.catalog}</Link>} />
      </div>
    );

  const playable = isPlayable(work);
  const hasGuests = work.chapters.some((c) => c.guest);
  const settings = pay();
  const bought = lastPurchase(work.id);
  const canBuy = work.type !== 'podcast' && settings.bookEnabled && settings.bookPrice > 0 && work.chapters.some((_, i) => chapterLocked(work, i));
  const current = player.isCurrent(work.id);
  const playing = current && player.playing;
  const pos = lib.getPosition(work.id);
  const resume = pos && !pos.finished && (pos.time > 3 || pos.chapterIndex > 0);
  const similar = works
    .filter((w) => w.id !== work.id)
    .map((w) => ({ w, score: (w.category === work.category ? 3 : 0) + w.moods.filter((m) => work.moods.includes(m)).length + (w.type === work.type ? 1 : 0) }))
    .sort((a, b) => b.score - a.score || b.w.plays - a.w.plays)
    .slice(0, 4)
    .map((x) => x.w);

  const facts: [string, string][] = [
    [t.common.category, t.categories[work.category]],
    [t.common.duration, formatDuration(work.durationMin, t)],
    [t.common.chapters, String(work.chapters.length)],
    [t.common.language, t.workLang[work.language]],
    ...(work.year ? ([[t.common.year, work.year]] as [string, string][]) : []),
  ];

  return (
    <article>
      {/* Masthead */}
      <header className="wrap grid grid-cols-1 gap-10 pt-24 sm:pt-32 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14 lg:gap-20">
        <div className="mx-auto w-full max-w-[420px] md:max-w-none">
          <Cover uid={`work-${work.id}`} spec={work.cover} title={work.coverTitle} subtitle={l(author?.name)} className="animate-fade shadow-2xl" />
        </div>
        <div className="flex flex-col justify-end">
          <p className="text-sm text-cream/55">
            <Link to={`/catalog?type=${work.type}`} className="hover:text-cream">{t.types[work.type]}</Link>
            <span className="mx-2 opacity-40">/</span>
            <Link to={`/catalog?cat=${work.category}`} className="hover:text-cream">{t.categories[work.category]}</Link>
          </p>
          <h1 className="display mt-4 animate-rise text-[clamp(2.6rem,6.5vw,5.6rem)]">{l(work.title)}</h1>
          <p className="mt-4 text-lg text-cream/75">
            {l(author?.name)}
            {author?.years && <span className="ml-2 text-cream/40">{author.years}</span>}
          </p>
          {work.voice && <p className="mt-1 text-sm text-cream/45">{l(work.voice)}</p>}
          <p className="lede mt-6 max-w-xl text-cream/80">{l(work.short)}</p>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-cream/15 pt-6 sm:grid-cols-3 lg:grid-cols-6">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[0.75rem] text-cream/45">{k}</dt>
                <dd className="mt-0.5 text-[0.95rem]">{v}</dd>
              </div>
            ))}
            {work.rating > 0 && <div>
              <dt className="text-[0.75rem] text-cream/45">{t.common.rating}</dt>
              <dd className="mt-0.5 flex items-center gap-1 text-[0.95rem]">
                <LuStar size={14} className="fill-red-soft text-red-soft" /> {work.rating.toFixed(1)}
              </dd>
            </div>}
          </dl>

          {bought && (
            <p className="mt-6 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-cream/15 px-4 py-2 text-[0.85rem]">
              <LuShoppingBag size={14} className="text-red-soft" aria-hidden="true" />
              {fill(t.profile.boughtOn, { d: new Date(bought.at).toLocaleDateString('ru-RU') })}
              <span className="text-cream/50">
                · {openUntil(work.id) > Date.now() ? fill(t.profile.bookOpenUntil, { d: new Date(openUntil(work.id)).toLocaleDateString('ru-RU') }) : t.profile.expired}
              </span>
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {playable ? (
              <button type="button" className="btn-red h-12 px-6" onClick={() => (current ? player.toggle() : player.play(work))}>
                {playing ? <LuPause size={17} /> : <LuPlay size={17} />}
                {playing ? t.common.pause : resume ? `${t.work.resume} ${formatTime(pos!.time)}` : t.work.listen}
              </button>
            ) : null}
            {playable && canBuy && (
              <Link to={`/profile?w=${encodeURIComponent(work.id)}`} className="btn-ghost h-12 px-5">
                <LuLock size={15} /> {bought ? t.profile.buyAgain : t.profile.buyBook} · {pay().bookPrice} {t.profile.currency}
              </Link>
            )}
            <FavoriteButton work={work} withLabel />
            <AddToPlaylist work={work} />
          </div>

          {playable ? (work.audioStatus === 'demo' &&
            <p className="mt-5 flex max-w-xl items-start gap-2 text-[0.82rem] text-cream/50">
              <LuInfo size={15} className="mt-0.5 shrink-0" /> {t.common.demoNote}
            </p>
          ) : (
            <div role="status" className="mt-6 max-w-xl border-l-2 border-red-soft bg-graphite px-5 py-4">
              {listeningClosed() && work.audioStatus !== 'soon' ? (
                <>
                  <p className="font-serif text-lg">{siteMessage(lang).title}</p>
                  {siteMessage(lang).text && <p className="mt-1 text-sm text-cream/65">{siteMessage(lang).text}</p>}
                </>
              ) : (
                <>
                  <p className="font-serif text-lg">{t.common.soonTitle}</p>
                  <p className="mt-1 text-sm text-cream/65">{t.common.soonText}</p>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      {hasGuests && <GuestList work={work} />}

      {/* About + contents */}
      <Reveal className="light mt-24 py-20 sm:py-24">
        <div className="wrap grid grid-cols-1 gap-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-24">
          <div>
            <h2 className="text-sm text-ink/50">{t.work.about}</h2>
            <p className="dropcap mt-6 max-w-[62ch] font-serif text-[1.2rem] leading-[1.75] sm:text-[1.3rem]">{l(work.about)}</p>
            {work.quote && (
              <blockquote className="mt-12 max-w-[30ch] border-t border-ink/20 pt-8 font-serif text-[1.8rem] italic leading-snug text-red sm:text-[2.3rem]">
                {l(work.quote)}
              </blockquote>
            )}
          </div>
          {!hasGuests && <div>
            <h2 className="text-sm text-ink/50">
              {t.work.chapters} <span className="tabular-nums">({work.chapters.length})</span>
            </h2>
            <ol className="mt-6">
              {work.chapters.map((c, i) => {
                const isCur = current && player.chapterIndex === i;
                const saved = pos && !pos.finished && pos.chapterIndex === i;
                return (
                  <li key={c.id} className="flex items-center gap-3 border-t border-ink/15">
                    {c.audio ? (
                      <button type="button" onClick={() => (isCur ? player.toggle() : player.play(work, i, 0))} className="group flex flex-1 items-center gap-4 py-3.5 text-left">
                        <span className="w-6 text-sm tabular-nums text-ink/40">{i + 1}</span>
                        <span className={`flex-1 font-serif text-[1.05rem] group-hover:underline group-hover:underline-offset-4 ${isCur ? 'text-red' : ''}`}>{l(c.title)}</span>
                        {isCur ? <WaveBars active={player.playing} className="text-red" /> : saved ? <span className="text-[0.75rem] tabular-nums text-red">{formatTime(pos!.time)}</span> : null}
                        {chapterLocked(work, i) && <LuLock size={13} className="text-ink/40" aria-label={t.profile.locked} />}
                        <span className="text-[0.75rem] tabular-nums text-ink/45">{formatDuration(Math.round(c.durationSec / 60), t)}</span>
                      </button>
                    ) : (
                      <div className="flex flex-1 items-center gap-4 py-3.5 text-ink/55">
                        <span className="w-6 text-sm tabular-nums text-ink/35">{i + 1}</span>
                        <span className="flex-1 font-serif text-[1.05rem]">{l(c.title)}</span>
                        <span className="text-[0.75rem] tabular-nums">{formatDuration(Math.round(c.durationSec / 60), t)}</span>
                      </div>
                    )}
                    {c.audio && !chapterLocked(work, i) && (
                      <a
                        href={c.audio}
                        download={`sado-khona-${work.id}-${i + 1}.mp3`}
                        onClick={() => lib.addDownload(work.id, i)}
                        aria-label={`${t.work.download}: ${l(c.title)}`}
                        title={t.work.download}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink/45 hover:bg-ink/5 hover:text-ink"
                      >
                        <LuDownload size={15} />
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>}
        </div>
      </Reveal>


      {/* Author */}
      {author && (
        <Reveal className="wrap mt-24 grid grid-cols-1 gap-6 md:grid-cols-[1fr_2fr] md:gap-16">
          <h2 className="text-sm text-cream/45">{t.work.author}</h2>
          <div>
            <p className="font-serif text-[2rem] leading-tight sm:text-[2.6rem]">{l(author.name)}</p>
            {author.years && <p className="mt-1 text-cream/45">{author.years}</p>}
            <p className="mt-5 max-w-[60ch] font-serif text-[1.15rem] leading-relaxed text-cream/75">{l(author.bio)}</p>
          </div>
        </Reveal>
      )}

      {/* Similar */}
      <Reveal className="wrap mt-24">
        <h2 className="section-title mb-10">{t.work.similar}</h2>
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
          {similar.map((w) => (
            <AudioCard key={w.id} work={w} />
          ))}
        </div>
      </Reveal>
    </article>
  );
}
