import { useState } from 'react';
import { LuExternalLink, LuPencil, LuPlus, LuSearch, LuTrash2 } from 'react-icons/lu';
import { Cover } from '../components/Cover';
import { useI18n } from '../context/I18nContext';
import { authorById } from '../data/authors';
import type { ContentType } from '../data/types';
import { isPlayable, works } from '../data/works';
import { normalize } from '../lib/format';
import { Link, setQuery, useLocation } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnPrimary, input, PageHead, useConfirm } from './ui';

export const TYPE_RU: Record<ContentType, string> = { audiobook: 'Аудиокнига', podcast: 'Подкаст', lecture: 'Лекция', story: 'Аудиоистория' };

export function WorksList() {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  const { query } = useLocation();
  const [q, setQ] = useState('');
  const type = (query.get('type') as ContentType | null) ?? null;
  const audio = query.get('audio');
  const terms = normalize(q).split(' ').filter(Boolean);
  const list = works.filter((w) => {
    if (type && w.type !== type) return false;
    if (audio === 'demo' && !isPlayable(w)) return false;
    if (!terms.length) return true;
    const hay = normalize(`${Object.values(w.title).join(' ')} ${Object.values(authorById(w.authorId)?.name ?? {}).join(' ')}`);
    return terms.every((t) => hay.includes(t));
  });

  const remove = async (id: string, title: string) => {
    if (!(await confirm(`Удалить «${title}» с сайта? Материал исчезнет из каталога, коллекций и с главной страницы.`, 'Удалить'))) return;
    await save((d) => {
      d.works = d.works.filter((w) => w.id !== id);
      d.collections = d.collections.map((c) => ({ ...c, workIds: c.workIds.filter((x) => x !== id) }));
      if (d.home.heroPickId === id) d.home.heroPickId = null;
    }, 'Материал удалён');
  };

  return (
    <>
      <PageHead
        title="Материалы"
        sub={`Аудиокниги, подкасты, лекции и аудиоистории — ${works.length}`}
        actions={
          <Link to="/admin/works/new" className={btnPrimary}>
            <LuPlus size={16} /> Добавить материал
          </Link>
        }
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Поиск</span>
          <LuSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Название или автор" className={`${input} pl-9`} />
        </label>
        <div className="scroll-row gap-1.5 pb-0">
          {([null, 'audiobook', 'podcast', 'lecture', 'story'] as (ContentType | null)[]).map((tp) => (
            <button key={tp ?? 'all'} type="button" aria-pressed={type === tp} onClick={() => setQuery({ type: tp })} className="chip h-9 shrink-0 text-[0.82rem]">
              {tp ? TYPE_RU[tp] : 'Все'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-cream/10">
        <div className="hidden grid-cols-[48px_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.3fr)_70px_110px_120px] gap-4 border-b border-cream/10 bg-graphite px-4 py-2.5 text-[0.75rem] text-cream/45 md:grid">
          <span />
          <span>Название</span>
          <span>Тип</span>
          <span>Автор</span>
          <span>Глав</span>
          <span>Аудио</span>
          <span className="text-right">Действия</span>
        </div>
        <ul className="divide-y divide-cream/10">
          {list.map((w) => (
            <li key={w.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-cream/[0.03] md:grid-cols-[48px_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.3fr)_70px_110px_120px]">
              <div className="row-span-2 md:row-span-1"><Cover uid={`adm-${w.id}`} spec={w.cover} bare label="" /></div>
              <div className="min-w-0">
                <Link to={`/admin/works/${w.id}`} className="block truncate font-serif text-[1.05rem] hover:underline hover:underline-offset-4">{w.title.tg}</Link>
                <p className="truncate text-[0.75rem] text-cream/45">{w.title.ru}</p>
              </div>
              <span className="hidden text-sm text-cream/70 md:block">{TYPE_RU[w.type]}</span>
              <span className="hidden truncate text-sm text-cream/70 md:block">{authorById(w.authorId)?.name.ru ?? '—'}</span>
              <span className="hidden text-sm tabular-nums text-cream/70 md:block">{w.chapters.length}</span>
              <span className="hidden md:block">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[0.72rem] ${isPlayable(w) ? 'bg-red-soft/15 text-red-soft' : 'bg-cream/10 text-cream/55'}`}>
                  {isPlayable(w) ? (w.audioStatus === 'demo' ? 'Тестовый звук' : 'Есть') : 'Скоро'}
                </span>
              </span>
              <div className="col-start-3 row-span-2 flex justify-end gap-0.5 md:col-start-auto md:row-span-1">
                <Link to={`/work/${w.id}`} title="Открыть на сайте" aria-label={`Открыть на сайте: ${w.title.tg}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-cream/10 hover:text-cream">
                  <LuExternalLink size={16} />
                </Link>
                <Link to={`/admin/works/${w.id}`} title="Изменить" aria-label={`Изменить: ${w.title.tg}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-cream/10 hover:text-cream">
                  <LuPencil size={16} />
                </Link>
                <button type="button" onClick={() => remove(w.id, w.title.tg)} title="Удалить" aria-label={`Удалить: ${w.title.tg}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-red hover:text-paper">
                  <LuTrash2 size={16} />
                </button>
              </div>
              <p className="col-start-2 text-[0.75rem] text-cream/45 md:hidden">
                {TYPE_RU[w.type]} / {w.chapters.length} гл. / {isPlayable(w) ? 'аудио есть' : 'аудио скоро'}
              </p>
            </li>
          ))}
          {!list.length && <li className="px-4 py-10 text-center text-cream/55">Ничего не найдено. Измените запрос или фильтр.</li>}
        </ul>
      </div>
    </>
  );
}
