import { type ReactNode, useMemo, useState } from 'react';
import { LuArrowDown, LuArrowUp, LuExternalLink, LuLoader, LuPlus, LuTrash2, LuUpload, LuX } from 'react-icons/lu';
import { Cover } from '../components/Cover';
import { useI18n } from '../context/I18nContext';
import { authors } from '../data/authors';
import { allCategories } from '../data/collections';
import type { CategoryId, Chapter, ContentType, CoverMotif, CoverSpec, CoverTone, MoodId, Work, WorkLanguage } from '../data/types';
import { workById, works } from '../data/works';
import { Link, navigate } from '../lib/router';
import { IS_DEMO } from '../config';
import { uploadFile } from './api';
import { useAdmin } from './AdminApp';
import { btnDanger, btnGhost, btnPrimary, emptyL10n, Field, input, L10nField, PageHead, Toggle, useConfirm } from './ui';
import { TYPE_RU } from './WorksList';

export const CAT_RU: Record<CategoryId, string> = {
  literature: 'Литература', poetry: 'Поэзия', philosophy: 'Мудрость и философия', history: 'История', psychology: 'Психология',
  culture: 'Культура', business: 'Бизнес', science: 'Наука', education: 'Образование', kids: 'Детям',
};
const MOOD_RU: Record<MoodId, string> = { reflect: 'Подумать', relax: 'Отдохнуть', inspire: 'Вдохновиться', learn: 'Узнать больше', story: 'История', road: 'Для дороги' };
const TONES: [CoverTone, string, string][] = [
  ['red', 'Красный', '#8F2929'], ['ink', 'Чёрный', '#101010'], ['graphite', 'Графит', '#1B1B1B'], ['cream', 'Кремовый', '#F0EDE6'], ['paper', 'Белый', '#FFFFFF'],
];
const MOTIFS: [CoverMotif, string][] = [
  ['arch', 'Арки'], ['star', 'Звезда'], ['tile', 'Орнамент'], ['sun', 'Солнце'], ['moon', 'Луна'], ['waves', 'Волны'],
  ['river', 'Река'], ['lines', 'Строки'], ['rings', 'Круги'], ['eye', 'Глаз'],
];

/** Tone + motif picker with a live cover preview (also used by collections). */
export function CoverPicker({ value, onChange, title, subtitle }: { value: CoverSpec; onChange: (v: CoverSpec) => void; title?: string; subtitle?: string }) {
  return (
    <div className="space-y-5">
      <div className="w-44">
        <Cover uid="picker" spec={value} title={title} subtitle={subtitle} />
      </div>
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-[0.8rem] text-cream/60">Цвет</p>
          <div className="flex flex-wrap gap-2">
            {TONES.map(([v, l, hex]) => (
              <button key={v} type="button" title={l} aria-label={l} aria-pressed={value.tone === v} onClick={() => onChange({ ...value, tone: v })} className={`h-9 w-9 rounded-full border-2 transition-transform ${value.tone === v ? 'scale-110 border-red-soft' : 'border-cream/20 hover:border-cream/60'}`} style={{ background: hex }} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[0.8rem] text-cream/60">Рисунок</p>
          <div className="flex flex-wrap gap-1.5">
            {MOTIFS.map(([v, l]) => (
              <button key={v} type="button" aria-pressed={value.motif === v} onClick={() => onChange({ ...value, motif: v })} className="chip h-8 px-3 text-[0.8rem]">
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

function blankWork(): Work {
  return {
    id: '',
    type: 'audiobook',
    title: emptyL10n(),
    coverTitle: '',
    authorId: authors[0]?.id ?? '',
    category: 'literature',
    language: 'tg',
    short: emptyL10n(),
    about: emptyL10n(),
    durationMin: 60,
    sessionMin: 20,
    chapters: [{ id: 'new-1', title: { tg: 'Боби 1', ru: 'Глава 1', en: 'Chapter 1' }, durationSec: 1200 }],
    rating: 0,
    plays: 0,
    addedAt: new Date().toISOString().slice(0, 10),
    cover: { tone: 'red', motif: 'arch' },
    moods: [],
    audioStatus: 'soon',
  };
}

function Section({ title, children, hint }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
      <h2 className="font-serif text-[1.3rem]">{title}</h2>
      {hint && <p className="mt-1 text-[0.8rem] text-cream/45">{hint}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function WorkEditor({ id }: { id: string | null }) {
  useI18n();
  const { save, session } = useAdmin();
  const confirm = useConfirm();
  const original = id ? workById(id) : undefined;
  const [w, setW] = useState<Work>(() => (original ? structuredClone(original) : blankWork()));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const dirty = useMemo(() => JSON.stringify(w) !== JSON.stringify(original ?? blankWork()), [w, original]);
  const set = <K extends keyof Work>(k: K, v: Work[K]) => setW((x) => ({ ...x, [k]: v }));

  if (id && !original)
    return (
      <>
        <PageHead title="Материал не найден" />
        <Link to="/admin/works" className={btnGhost}>К списку материалов</Link>
      </>
    );

  const setChapter = (i: number, patch: Partial<Chapter>) => set('chapters', w.chapters.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  const moveChapter = (i: number, d: number) => {
    const next = [...w.chapters];
    const [c] = next.splice(i, 1);
    next.splice(i + d, 0, c);
    set('chapters', next);
  };

  const submit = async () => {
    const errs: string[] = [];
    if (!w.title.tg.trim()) errs.push('Укажите название на таджикском.');
    if (!w.authorId) errs.push('Выберите автора.');
    if (!w.chapters.length) errs.push('Добавьте хотя бы одну главу.');
    if (w.audioStatus !== 'soon' && !w.chapters.some((c) => c.audio)) errs.push('Статус «Аудио есть», но ни у одной главы нет файла. Загрузите файл или выберите «Скоро».');
    setErrors(errs);
    if (errs.length) return window.scrollTo({ top: 0, behavior: 'smooth' });
    setBusy(true);
    let finalId = w.id;
    if (!finalId) {
      const base = slug(w.title.en || w.coverTitle || '') || `work-${Date.now().toString(36)}`;
      finalId = base;
      let n = 2;
      while (works.some((x) => x.id === finalId)) finalId = `${base}-${n++}`;
    }
    const result: Work = {
      ...w,
      id: finalId,
      coverTitle: w.coverTitle.trim() || w.title.tg,
      title: { tg: w.title.tg, ru: w.title.ru || w.title.tg, en: w.title.en || w.title.ru || w.title.tg },
      chapters: w.chapters.map((c, i) => ({ ...c, id: `${finalId}-${i + 1}` })),
    };
    const ok = await save((d) => {
      const i = d.works.findIndex((x) => x.id === finalId);
      if (i >= 0) d.works[i] = result;
      else d.works.unshift(result);
    }, id ? 'Изменения сохранены' : 'Материал добавлен');
    setBusy(false);
    if (ok) {
      setW(structuredClone(result));
      if (!id) navigate(`/admin/works/${finalId}`, { replace: true });
    }
  };

  const remove = async () => {
    if (!original || !(await confirm(`Удалить «${original.title.tg}» с сайта? Материал исчезнет из каталога, коллекций и с главной страницы.`, 'Удалить'))) return;
    const ok = await save((d) => {
      d.works = d.works.filter((x) => x.id !== original.id);
      d.collections = d.collections.map((c) => ({ ...c, workIds: c.workIds.filter((x) => x !== original.id) }));
      if (d.home.heroPickId === original.id) d.home.heroPickId = null;
    }, 'Материал удалён');
    if (ok) navigate('/admin/works');
  };

  const authorName = authors.find((a) => a.id === w.authorId)?.name.ru;

  return (
    <>
      <PageHead
        title={id ? w.title.tg || 'Без названия' : 'Новый материал'}
        sub={id ? `${TYPE_RU[w.type]} / адрес на сайте: #/work/${w.id}` : 'Заполните поля и нажмите «Сохранить». Поля со звёздочкой обязательны.'}
        actions={
          id && (
            <Link to={`/work/${id}`} className={btnGhost}>
              <LuExternalLink size={16} /> Открыть на сайте
            </Link>
          )
        }
      />
      {errors.length > 0 && (
        <div role="alert" className="mb-6 rounded-xl border border-red-soft/40 bg-red/15 px-5 py-4 text-sm">
          {errors.map((e) => (
            <p key={e}>{e}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="space-y-6">
          <Section title="Основное">
            <L10nField label="Название" value={w.title} onChange={(v) => set('title', v)} required />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Тип">
                <select value={w.type} onChange={(e) => set('type', e.target.value as ContentType)} className={input}>
                  {(Object.keys(TYPE_RU) as ContentType[]).map((k) => <option key={k} value={k}>{TYPE_RU[k]}</option>)}
                </select>
              </Field>
              <Field label="Категория">
                <select value={w.category} onChange={(e) => set('category', e.target.value as CategoryId)} className={input}>
                  {allCategories.map((c) => <option key={c} value={c}>{CAT_RU[c]}</option>)}
                </select>
              </Field>
              <Field label="Автор *" hint="Нет в списке? Сначала добавьте его в разделе «Авторы».">
                <select value={w.authorId} onChange={(e) => set('authorId', e.target.value)} className={input}>
                  {authors.map((a) => <option key={a.id} value={a.id}>{a.name.ru}</option>)}
                </select>
              </Field>
              <Field label="Язык записи">
                <select value={w.language} onChange={(e) => set('language', e.target.value as WorkLanguage)} className={input}>
                  <option value="tg">Таджикский</option>
                  <option value="ru">Русский</option>
                  <option value="en">Английский</option>
                  <option value="fa">Персидский</option>
                </select>
              </Field>
              <Field label="Год создания">
                <input value={w.year ?? ''} onChange={(e) => set('year', e.target.value || undefined)} className={input} placeholder="напр. 1949" />
              </Field>
              <Field label="Дата добавления" hint="Влияет на блок «Новинки».">
                <input type="date" value={w.addedAt} onChange={(e) => set('addedAt', e.target.value)} className={input} />
              </Field>
            </div>
          </Section>

          <Section title="Описание" hint="Короткое описание показывается в карточках, полное — на странице материала.">
            <L10nField label="Короткое описание" value={w.short} onChange={(v) => set('short', v)} />
            <L10nField label="Полное описание" value={w.about} onChange={(v) => set('about', v)} multiline />
            <L10nField label="Цитата (необязательно)" value={w.quote ?? emptyL10n()} onChange={(v) => set('quote', v.tg || v.ru || v.en ? v : undefined)} />
            <L10nField label="Чтец или ведущий (необязательно)" value={w.voice ?? emptyL10n()} onChange={(v) => set('voice', v.tg || v.ru || v.en ? v : undefined)} />
          </Section>

          <Section title="Главы и аудио" hint="Порядок глав — порядок воспроизведения. Файл главы: MP3, лучше 64–96 kbps для речи.">
            <Field label="Статус аудио">
              <select value={w.audioStatus} onChange={(e) => set('audioStatus', e.target.value as Work['audioStatus'])} className={`${input} max-w-xs`}>
                <option value="full">Аудио есть — показывать кнопку «Слушать»</option>
                <option value="demo">Тестовый звук (демо)</option>
                <option value="soon">Скоро — показывать «Аудио скоро»</option>
              </select>
            </Field>
            <ol className="space-y-3">
              {w.chapters.map((c, i) => (
                <li key={i} className="rounded-lg border border-cream/10 bg-ink/60 p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-sm text-cream/60">Глава {i + 1}</span>
                    <div className="flex gap-0.5">
                      <button type="button" disabled={i === 0} onClick={() => moveChapter(i, -1)} aria-label="Выше" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowUp size={15} /></button>
                      <button type="button" disabled={i === w.chapters.length - 1} onClick={() => moveChapter(i, 1)} aria-label="Ниже" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-cream/10 disabled:opacity-30"><LuArrowDown size={15} /></button>
                      <button type="button" onClick={() => set('chapters', w.chapters.filter((_, j) => j !== i))} aria-label="Удалить главу" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-cream/55 hover:bg-red hover:text-paper"><LuTrash2 size={15} /></button>
                    </div>
                  </div>
                  <L10nField label="Название главы" value={c.title} onChange={(v) => setChapter(i, { title: v })} />
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[140px_1fr]">
                    <Field label="Длительность, мин">
                      <input type="number" min={0} value={Math.round(c.durationSec / 60)} onChange={(e) => setChapter(i, { durationSec: Number(e.target.value) * 60 })} className={input} />
                    </Field>
                    <Field label="Аудиофайл">
                      <div className="flex gap-2">
                        <input value={c.audio?.startsWith('blob:') ? 'файл загружен (временно)' : c.audio ?? ''} readOnly={c.audio?.startsWith('blob:')} onChange={(e) => setChapter(i, { audio: e.target.value || undefined })} placeholder="audio/kniga/01.mp3 или ссылка" className={input} />
                        <label className={`${btnGhost} shrink-0 cursor-pointer`}>
                          {uploading === i ? <LuLoader size={15} className="animate-spin" /> : <LuUpload size={15} />}
                          <span className="hidden sm:inline">Загрузить</span>
                          <input
                            type="file"
                            accept="audio/*"
                            className="sr-only"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              setUploading(i);
                              try {
                                setChapter(i, { audio: await uploadFile(f, session.token) });
                              } finally {
                                setUploading(null);
                              }
                            }}
                          />
                        </label>
                        {c.audio && (
                          <button type="button" onClick={() => setChapter(i, { audio: undefined })} aria-label="Убрать файл" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-cream/50 hover:bg-cream/10"><LuX size={15} /></button>
                        )}
                      </div>
                    </Field>
                  </div>
                </li>
              ))}
            </ol>
            <button
              type="button"
              className={btnGhost}
              onClick={() => {
                const n = w.chapters.length + 1;
                set('chapters', [...w.chapters, { id: `new-${n}`, title: { tg: `Боби ${n}`, ru: `Глава ${n}`, en: `Chapter ${n}` }, durationSec: 1200 }]);
              }}
            >
              <LuPlus size={16} /> Добавить главу
            </button>
            {IS_DEMO && <p className="text-[0.78rem] text-cream/40">В демо-режиме загруженный файл играет, пока открыта вкладка. С сервером Railway файл сохраняется навсегда.</p>}
          </Section>

          <Section title="Параметры">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Field label="Общая длительность, мин">
                <input type="number" min={0} value={w.durationMin} onChange={(e) => set('durationMin', Number(e.target.value))} className={input} />
              </Field>
              <Field label="Один раз слушать, мин" hint="Для «Слушай по времени».">
                <input type="number" min={1} value={w.sessionMin} onChange={(e) => set('sessionMin', Number(e.target.value))} className={input} />
              </Field>
              <Field label="Рейтинг">
                <input type="number" min={0} max={5} step={0.1} value={w.rating} onChange={(e) => set('rating', Number(e.target.value))} className={input} />
              </Field>
              <Field label="Прослушиваний">
                <input type="number" min={0} value={w.plays} onChange={(e) => set('plays', Number(e.target.value))} className={input} />
              </Field>
            </div>
            <div>
              <p className="mb-2 text-[0.8rem] text-cream/60">Настроение (попадёт в подборки по настроению)</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(MOOD_RU) as MoodId[]).map((m) => (
                  <button key={m} type="button" aria-pressed={w.moods.includes(m)} onClick={() => set('moods', w.moods.includes(m) ? w.moods.filter((x) => x !== m) : [...w.moods, m])} className="chip h-8 px-3 text-[0.8rem]">
                    {MOOD_RU[m]}
                  </button>
                ))}
              </div>
            </div>
            <Toggle checked={!!w.editorsChoice} onChange={(v) => set('editorsChoice', v || undefined)} label="Показывать в «Выборе редакции» на главной" />
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-6">
          <Section title="Обложка">
            <Field label="Надпись на обложке" hint="По умолчанию — таджикское название.">
              <input value={w.coverTitle} onChange={(e) => set('coverTitle', e.target.value)} placeholder={w.title.tg} className={input} />
            </Field>
            <CoverPicker value={w.cover} onChange={(v) => set('cover', v)} title={w.coverTitle || w.title.tg} subtitle={authorName} />
          </Section>
        </aside>
      </div>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-cream/10 bg-ink/95 backdrop-blur-md lg:left-[248px]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div>
            {original && (
              <button type="button" className={btnDanger} onClick={remove}>
                <LuTrash2 size={16} /> <span className="hidden sm:inline">Удалить</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {dirty && <span className="hidden text-[0.8rem] text-cream/50 sm:inline">Есть несохранённые изменения</span>}
            <Link to="/admin/works" className={btnGhost}>Отмена</Link>
            <button type="button" className={btnPrimary} disabled={busy || (!!id && !dirty)} onClick={submit}>
              {busy && <LuLoader size={16} className="animate-spin" />} Сохранить
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
