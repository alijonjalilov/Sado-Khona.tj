import { useMemo, useState } from 'react';
import { LuArrowDown, LuArrowUp, LuExternalLink } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { home, type HomeSettings, type HomeSectionId } from '../data/store';
import { isPlayable, works } from '../data/works';
import { Link } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnGhost, btnPrimary, input, PageHead, Toggle } from './ui';

const SECTION_RU: Record<HomeSectionId, string> = {
  editors: 'Выбор редакции',
  popular: 'Популярное',
  categories: 'Категории',
  moods: 'Подборки по настроению',
  new: 'Новинки',
  continue: 'Продолжить прослушивание (видно, если человек что-то начал)',
};

export function HomeAdmin() {
  useI18n();
  const { save } = useAdmin();
  const [h, setH] = useState<HomeSettings>(() => structuredClone(home));
  const [editors, setEditors] = useState<string[]>(() => works.filter((w) => w.editorsChoice).map((w) => w.id));
  const dirty = useMemo(
    () => JSON.stringify(h) !== JSON.stringify(home) || editors.join() !== works.filter((w) => w.editorsChoice).map((w) => w.id).join(),
    [h, editors],
  );
  const moveSection = (i: number, d: number) => {
    const s = [...h.sections];
    const [x] = s.splice(i, 1);
    s.splice(i + d, 0, x);
    setH({ ...h, sections: s });
  };
  const moveEditor = (i: number, d: number) => {
    const s = [...editors];
    const [x] = s.splice(i, 1);
    s.splice(i + d, 0, x);
    setEditors(s);
  };

  const submit = () =>
    save((d) => {
      d.home = h;
      // editor's choice: flag + order (selected titles move to the front of the catalogue in this order)
      const chosen = editors.map((id) => d.works.find((w) => w.id === id)!).filter(Boolean);
      const rest = d.works.filter((w) => !editors.includes(w.id));
      d.works = [...chosen.map((w) => ({ ...w, editorsChoice: true })), ...rest.map((w) => ({ ...w, editorsChoice: undefined }))];
    }, 'Главная страница обновлена');

  return (
    <>
      <PageHead
        title="Главная страница"
        sub="Что увидит человек, открыв сайт."
        actions={
          <Link to="/" className={btnGhost}>
            <LuExternalLink size={16} /> Посмотреть главную
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
          <h2 className="font-serif text-[1.3rem]">Рекомендация дня</h2>
          <p className="mt-1 text-[0.8rem] text-cream/45">Карточка с кнопкой Play в первом экране.</p>
          <select value={h.heroPickId ?? ''} onChange={(e) => setH({ ...h, heroPickId: e.target.value || null })} className={`${input} mt-4`}>
            <option value="">Автоматически — каждый день новая (из материалов с аудио)</option>
            {works.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title.tg}{isPlayable(w) ? '' : ' (без аудио)'}
              </option>
            ))}
          </select>

          <h2 className="mt-10 font-serif text-[1.3rem]">Блоки и их порядок</h2>
          <p className="mt-1 text-[0.8rem] text-cream/45">Первый экран (заголовок и рекомендация дня) всегда сверху.</p>
          <ol className="mt-4 divide-y divide-cream/10 rounded-lg border border-cream/10">
            {h.sections.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 px-3 py-2.5">
                <Toggle checked={s.visible} onChange={(v) => setH({ ...h, sections: h.sections.map((x) => (x.id === s.id ? { ...x, visible: v } : x)) })} label={`Показывать: ${SECTION_RU[s.id]}`} hideLabel />
                <span className={`min-w-0 flex-1 text-sm ${s.visible ? '' : 'text-cream/40 line-through'}`}>{SECTION_RU[s.id]}</span>
                <button type="button" disabled={i === 0} onClick={() => moveSection(i, -1)} aria-label="Выше" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowUp size={14} /></button>
                <button type="button" disabled={i === h.sections.length - 1} onClick={() => moveSection(i, 1)} aria-label="Ниже" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowDown size={14} /></button>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
          <h2 className="font-serif text-[1.3rem]">Выбор редакции</h2>
          <p className="mt-1 text-[0.8rem] text-cream/45">Первый материал показывается крупно, следующие четыре — карточками.</p>
          <ol className="mt-4 divide-y divide-cream/10 rounded-lg border border-cream/10">
            {editors.map((id, i) => (
              <li key={id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-5 text-[0.78rem] tabular-nums text-cream/40">{i + 1}</span>
                <span className={`min-w-0 flex-1 truncate text-sm ${i === 0 ? 'font-medium' : ''}`}>
                  {works.find((w) => w.id === id)?.title.tg}
                  {i === 0 && <span className="ml-2 text-[0.72rem] text-red-soft">крупно</span>}
                  {i > 4 && <span className="ml-2 text-[0.72rem] text-cream/40">не помещается на главной</span>}
                </span>
                <button type="button" disabled={i === 0} onClick={() => moveEditor(i, -1)} aria-label="Выше" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowUp size={14} /></button>
                <button type="button" disabled={i === editors.length - 1} onClick={() => moveEditor(i, 1)} aria-label="Ниже" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowDown size={14} /></button>
                <button type="button" onClick={() => setEditors(editors.filter((x) => x !== id))} className="text-[0.78rem] text-cream/50 hover:text-cream">Убрать</button>
              </li>
            ))}
          </ol>
          <select value="" onChange={(e) => e.target.value && setEditors([...editors, e.target.value])} className={`${input} mt-3`} aria-label="Добавить в выбор редакции">
            <option value="">Добавить материал…</option>
            {works.filter((w) => !editors.includes(w.id)).map((w) => <option key={w.id} value={w.id}>{w.title.tg}</option>)}
          </select>
        </section>
      </div>
      <div className="mt-6 flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={!dirty} onClick={submit}>Сохранить</button>
        {dirty && <span className="text-[0.8rem] text-cream/50">Есть несохранённые изменения</span>}
      </div>
    </>
  );
}
