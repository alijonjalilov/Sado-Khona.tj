import { useMemo, useState } from 'react';
import { LuRotateCcw, LuSearch } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import type { L10n, Lang } from '../data/types';
import { flattenDict, seedText } from '../data/store';
import { dictionaries } from '../locales';
import { useAdmin } from './AdminApp';
import { btnPrimary, input, LANGS, PageHead } from './ui';

const GROUP_RU: Record<string, string> = {
  brand: 'Бренд и слоганы', nav: 'Меню', hero: 'Первый экран', home: 'Главная', categories: 'Категории', types: 'Типы', typesPlural: 'Типы (мн. число)',
  workLang: 'Языки записи', moods: 'Настроения', common: 'Общие надписи', catalog: 'Каталог', audiobooks: 'Аудиокниги', podcasts: 'Подкасты',
  lectures: 'Лекции', collections: 'Коллекции', work: 'Страница материала', discover: 'Discover', library: 'Моя библиотека', player: 'Плеер',
  search: 'Поиск', about: 'О проекте', footer: 'Подвал', toast: 'Уведомления', meta: 'SEO: заголовки и описания', profile: 'Профиль', langName: 'Название языка',
};

export function TextsAdmin() {
  const { contentVersion } = useI18n();
  const { save } = useAdmin();
  const current = useMemo(() => {
    const out: Record<string, L10n> = {};
    for (const l of ['tg', 'ru', 'en'] as Lang[]) for (const [p, v] of Object.entries(flattenDict(dictionaries[l]))) (out[p] ??= { tg: '', ru: '', en: '' })[l] = v;
    return out;
  }, [contentVersion]);
  const [draft, setDraft] = useState<Record<string, L10n>>(() => structuredClone(current));
  const groups = useMemo(() => [...new Set(Object.keys(current).map((k) => k.split('.')[0]))], [current]);
  const [group, setGroup] = useState('hero');
  const [q, setQ] = useState('');
  const changed = Object.keys(draft).filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(current[k]));

  const rows = Object.keys(draft).filter((k) => {
    if (q.trim()) {
      const s = q.toLowerCase();
      return k.toLowerCase().includes(s) || Object.values(draft[k]).some((v) => v.toLowerCase().includes(s));
    }
    return k.split('.')[0] === group;
  });

  const submit = () =>
    save((d) => {
      const texts: Record<string, Partial<L10n>> = {};
      for (const [p, v] of Object.entries(draft))
        for (const l of ['tg', 'ru', 'en'] as Lang[]) if (v[l] !== seedText(l, p)) (texts[p] ??= {})[l] = v[l];
      d.texts = texts;
    }, 'Тексты сохранены');

  return (
    <>
      <PageHead title="Тексты и переводы" sub="Все надписи интерфейса на трёх языках. Пустое поле не сохраняется — используйте «Вернуть»." />
      <div className="flex flex-col gap-3 sm:flex-row">
        <select value={group} onChange={(e) => { setGroup(e.target.value); setQ(''); }} className={`${input} sm:max-w-xs`} aria-label="Раздел">
          {groups.map((g) => <option key={g} value={g}>{GROUP_RU[g] ?? g}</option>)}
        </select>
        <label className="relative flex-1">
          <span className="sr-only">Поиск по текстам</span>
          <LuSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/40" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по всем текстам" className={`${input} pl-9`} />
        </label>
      </div>
      <ul className="mt-6 space-y-3">
        {rows.map((k) => {
          const isChanged = JSON.stringify(draft[k]) !== JSON.stringify(current[k]);
          const overridden = LANGS.some((l) => draft[k][l.code] !== seedText(l.code, k));
          const long = Math.max(...Object.values(draft[k]).map((v) => v.length)) > 70;
          return (
            <li key={k} className={`rounded-xl border p-4 ${isChanged ? 'border-red-soft/50 bg-red/10' : 'border-cream/10'}`}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <code className="text-[0.75rem] text-cream/45">{k}</code>
                {overridden && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, [k]: { tg: seedText('tg', k), ru: seedText('ru', k), en: seedText('en', k) } })}
                    className="inline-flex items-center gap-1 text-[0.75rem] text-cream/50 hover:text-cream"
                  >
                    <LuRotateCcw size={12} /> Вернуть исходный текст
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
                {LANGS.map((l) => (
                  <div key={l.code} className="relative">
                    <span className="pointer-events-none absolute left-3 top-2.5 text-[0.7rem] font-semibold text-cream/35">{l.label}</span>
                    {long ? (
                      <textarea rows={3} lang={l.code} aria-label={`${k} ${l.label}`} value={draft[k][l.code]} onChange={(e) => setDraft({ ...draft, [k]: { ...draft[k], [l.code]: e.target.value } })} className={`${input} h-auto py-2 pl-10 leading-relaxed`} />
                    ) : (
                      <input lang={l.code} aria-label={`${k} ${l.label}`} value={draft[k][l.code]} onChange={(e) => setDraft({ ...draft, [k]: { ...draft[k], [l.code]: e.target.value } })} className={`${input} pl-10`} />
                    )}
                  </div>
                ))}
              </div>
            </li>
          );
        })}
        {!rows.length && <li className="py-10 text-center text-cream/55">Ничего не найдено.</li>}
      </ul>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-cream/10 bg-ink/95 backdrop-blur-md lg:left-[248px]">
        <div className="mx-auto flex max-w-[1180px] items-center justify-end gap-3 px-5 py-3 sm:px-8">
          {changed.length > 0 && <span className="text-[0.8rem] text-cream/50">Изменено: {changed.length}</span>}
          <button type="button" className={btnPrimary} disabled={!changed.length} onClick={submit}>Сохранить тексты</button>
        </div>
      </div>
    </>
  );
}
