import { useState } from 'react';
import { LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { authors } from '../data/authors';
import type { Author } from '../data/types';
import { works } from '../data/works';
import { Link, navigate } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnDanger, btnGhost, btnPrimary, emptyL10n, Field, input, L10nField, PageHead, useConfirm } from './ui';

const countWorks = (id: string) => works.filter((w) => w.authorId === id).length;

export function AuthorsList() {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  const remove = async (a: Author) => {
    const n = countWorks(a.id);
    if (n > 0) {
      await confirm(`Нельзя удалить «${a.name.ru}»: у автора ${n} материал(ов). Сначала удалите их или назначьте другого автора.`, 'Понятно');
      return;
    }
    if (await confirm(`Удалить автора «${a.name.ru}»?`, 'Удалить')) await save((d) => void (d.authors = d.authors.filter((x) => x.id !== a.id)), 'Автор удалён');
  };
  return (
    <>
      <PageHead title="Авторы" sub={`Авторы, ведущие и редакция — ${authors.length}`} actions={<Link to="/admin/authors/new" className={btnPrimary}><LuPlus size={16} /> Добавить автора</Link>} />
      <ul className="divide-y divide-cream/10 rounded-xl border border-cream/10">
        {authors.map((a) => (
          <li key={a.id} className="flex items-center gap-4 px-4 py-3.5 hover:bg-cream/[0.03]">
            <div className="min-w-0 flex-1">
              <Link to={`/admin/authors/${a.id}`} className="font-serif text-[1.1rem] hover:underline hover:underline-offset-4">{a.name.tg}</Link>
              <p className="truncate text-[0.78rem] text-cream/45">
                {a.name.ru}{a.years ? ` / ${a.years}` : ''}
              </p>
            </div>
            <span className="text-sm tabular-nums text-cream/55">{countWorks(a.id)} мат.</span>
            <Link to={`/admin/authors/${a.id}`} aria-label={`Изменить: ${a.name.ru}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-cream/10 hover:text-cream"><LuPencil size={16} /></Link>
            <button type="button" onClick={() => remove(a)} aria-label={`Удалить: ${a.name.ru}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/55 hover:bg-red hover:text-paper"><LuTrash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AuthorEditor({ id }: { id: string | null }) {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  const original = id ? authors.find((a) => a.id === id) : undefined;
  const [a, setA] = useState<Author>(() => (original ? structuredClone(original) : { id: '', name: emptyL10n(), bio: emptyL10n() }));
  const [error, setError] = useState('');
  if (id && !original) return <PageHead title="Автор не найден" />;

  const submit = async () => {
    if (!a.name.tg.trim()) return setError('Укажите имя на таджикском.');
    setError('');
    const newId = a.id || `author-${Date.now().toString(36)}`;
    const result: Author = { ...a, id: newId, name: { tg: a.name.tg, ru: a.name.ru || a.name.tg, en: a.name.en || a.name.ru || a.name.tg } };
    const ok = await save((d) => {
      const i = d.authors.findIndex((x) => x.id === newId);
      if (i >= 0) d.authors[i] = result;
      else d.authors.push(result);
    }, id ? 'Изменения сохранены' : 'Автор добавлен');
    if (ok) navigate('/admin/authors');
  };

  return (
    <>
      <PageHead title={id ? a.name.tg : 'Новый автор'} sub={id ? `Материалов: ${countWorks(a.id)}` : undefined} />
      {error && <p role="alert" className="mb-5 rounded-xl border border-red-soft/40 bg-red/15 px-5 py-3 text-sm">{error}</p>}
      <div className="max-w-4xl space-y-6 rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
        <L10nField label="Имя" value={a.name} onChange={(v) => setA({ ...a, name: v })} required />
        <Field label="Годы жизни" className="max-w-xs">
          <input value={a.years ?? ''} onChange={(e) => setA({ ...a, years: e.target.value || undefined })} placeholder="напр. 1878–1954" className={input} />
        </Field>
        <L10nField label="Биография" value={a.bio} onChange={(v) => setA({ ...a, bio: v })} multiline />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} onClick={submit}>Сохранить</button>
        <Link to="/admin/authors" className={btnGhost}>Отмена</Link>
        {original && (
          <button
            type="button"
            className={`${btnDanger} ml-auto`}
            onClick={async () => {
              if (countWorks(original.id) > 0) return void (await confirm('У автора есть материалы. Сначала удалите их или назначьте другого автора.', 'Понятно'));
              if (await confirm(`Удалить автора «${original.name.ru}»?`, 'Удалить')) {
                if (await save((d) => void (d.authors = d.authors.filter((x) => x.id !== original.id)), 'Автор удалён')) navigate('/admin/authors');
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
