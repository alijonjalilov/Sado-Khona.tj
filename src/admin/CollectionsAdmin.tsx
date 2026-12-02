import { useState } from 'react';
import { LuArrowDown, LuArrowUp, LuPencil, LuPlus, LuTrash2, LuX } from 'react-icons/lu';
import { Cover } from '../components/Cover';
import { useI18n } from '../context/I18nContext';
import { curatedCollections, moodCollections } from '../data/collections';
import type { Collection } from '../data/types';
import { workById, works } from '../data/works';
import { Link, navigate } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnDanger, btnGhost, btnPrimary, emptyL10n, input, L10nField, PageHead, useConfirm } from './ui';
import { CoverPicker } from './WorkEditor';

export function CollectionsList() {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  return (
    <>
      <PageHead title="Коллекции" sub="Подборки редакции показываются на странице «Коллекции»." actions={<Link to="/admin/collections/new" className={btnPrimary}><LuPlus size={16} /> Новая коллекция</Link>} />
      <ul className="divide-y divide-cream/10 rounded-xl border border-cream/10">
        {curatedCollections.map((c) => (
          <li key={c.id} className="flex items-center gap-4 px-4 py-3 hover:bg-cream/[0.03]">
            <div className="w-9 shrink-0"><Cover uid={`ac-${c.id}`} spec={c.cover} bare label="" /></div>
            <div className="min-w-0 flex-1">
              <Link to={`/admin/collections/${c.id}`} className="font-serif text-[1.08rem] hover:underline hover:underline-offset-4">{c.title.ru}</Link>
              <p className="truncate text-[0.78rem] text-cream/45">{c.description.ru}</p>
            </div>
            <span className="text-sm tabular-nums text-cream/55">{c.workIds.length}</span>
            <Link to={`/admin/collections/${c.id}`} aria-label={`Изменить: ${c.title.ru}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-cream/10 hover:text-cream"><LuPencil size={16} /></Link>
            <button
              type="button"
              aria-label={`Удалить: ${c.title.ru}`}
              onClick={async () => {
                if (await confirm(`Удалить коллекцию «${c.title.ru}»? Сами материалы останутся на сайте.`, 'Удалить')) await save((d) => void (d.collections = d.collections.filter((x) => x.id !== c.id)), 'Коллекция удалена');
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-red hover:text-paper"
            >
              <LuTrash2 size={16} />
            </button>
          </li>
        ))}
      </ul>

      <h2 className="mb-2 mt-12 font-serif text-[1.4rem]">Подборки по настроению</h2>
      <p className="mb-4 max-w-2xl text-sm text-cream/55">Собираются автоматически: материал попадает в подборку, если в его настройках отмечено это настроение.</p>
      <div className="flex flex-wrap gap-2">
        {moodCollections.map((c) => (
          <span key={c.id} className="rounded-full border border-cream/15 px-4 py-2 text-sm text-cream/75">
            {c.title.ru} <span className="tabular-nums text-cream/40">{c.workIds.length}</span>
          </span>
        ))}
      </div>
    </>
  );
}

export function CollectionEditor({ id }: { id: string | null }) {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  const original = id ? curatedCollections.find((c) => c.id === id) : undefined;
  const [c, setC] = useState<Collection>(() => (original ? structuredClone(original) : { id: '', title: emptyL10n(), description: emptyL10n(), workIds: [], cover: { tone: 'ink', motif: 'tile' } }));
  const [error, setError] = useState('');
  const [pick, setPick] = useState('');
  if (id && !original) return <PageHead title="Коллекция не найдена" />;

  const move = (i: number, d: number) => {
    const ids = [...c.workIds];
    const [x] = ids.splice(i, 1);
    ids.splice(i + d, 0, x);
    setC({ ...c, workIds: ids });
  };
  const submit = async () => {
    if (!c.title.tg.trim()) return setError('Укажите название на таджикском.');
    const newId = c.id || `collection-${Date.now().toString(36)}`;
    const result = { ...c, id: newId, title: { tg: c.title.tg, ru: c.title.ru || c.title.tg, en: c.title.en || c.title.ru || c.title.tg } };
    const ok = await save((d) => {
      const i = d.collections.findIndex((x) => x.id === newId);
      if (i >= 0) d.collections[i] = result;
      else d.collections.push(result);
    }, id ? 'Изменения сохранены' : 'Коллекция создана');
    if (ok) navigate('/admin/collections');
  };

  return (
    <>
      <PageHead title={id ? c.title.ru || c.title.tg : 'Новая коллекция'} />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-soft/40 bg-red/15 px-5 py-3 text-sm">{error}</p>}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
          <L10nField label="Название" value={c.title} onChange={(v) => setC({ ...c, title: v })} required />
          <L10nField label="Описание" value={c.description} onChange={(v) => setC({ ...c, description: v })} />
          <div>
            <p className="mb-2 text-[0.8rem] text-cream/60">Материалы в коллекции — {c.workIds.length}</p>
            <ol className="divide-y divide-cream/10 rounded-lg border border-cream/10">
              {c.workIds.map((wid, i) => {
                const w = workById(wid);
                return (
                  <li key={wid} className="flex items-center gap-3 px-3 py-2">
                    <span className="w-5 text-[0.78rem] tabular-nums text-cream/40">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-sm">{w?.title.tg ?? wid}</span>
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Выше" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowUp size={14} /></button>
                    <button type="button" disabled={i === c.workIds.length - 1} onClick={() => move(i, 1)} aria-label="Ниже" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowDown size={14} /></button>
                    <button type="button" onClick={() => setC({ ...c, workIds: c.workIds.filter((x) => x !== wid) })} aria-label="Убрать" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-red hover:text-paper"><LuX size={14} /></button>
                  </li>
                );
              })}
              {!c.workIds.length && <li className="px-3 py-4 text-sm text-cream/50">Пока пусто — добавьте материалы ниже.</li>}
            </ol>
            <div className="mt-3 flex gap-2">
              <select value={pick} onChange={(e) => setPick(e.target.value)} className={input} aria-label="Материал для добавления">
                <option value="">Выберите материал…</option>
                {works.filter((w) => !c.workIds.includes(w.id)).map((w) => <option key={w.id} value={w.id}>{w.title.tg}</option>)}
              </select>
              <button type="button" className={`${btnGhost} shrink-0`} disabled={!pick} onClick={() => { setC({ ...c, workIds: [...c.workIds, pick] }); setPick(''); }}>
                <LuPlus size={16} /> Добавить
              </button>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
          <h2 className="mb-4 font-serif text-[1.3rem]">Обложка</h2>
          <CoverPicker value={c.cover} onChange={(v) => setC({ ...c, cover: v })} />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={submit}>Сохранить</button>
        <Link to="/admin/collections" className={btnGhost}>Отмена</Link>
        {original && (
          <button
            type="button"
            className={`${btnDanger} ml-auto`}
            onClick={async () => {
              if (await confirm(`Удалить коллекцию «${original.title.ru}»? Сами материалы останутся на сайте.`, 'Удалить')) {
                if (await save((d) => void (d.collections = d.collections.filter((x) => x.id !== original.id)), 'Коллекция удалена')) navigate('/admin/collections');
              }
            }}
          >
            <LuTrash2 size={16} /> Удалить
          </button>
        )}
      </div>
    </>
  );
}
