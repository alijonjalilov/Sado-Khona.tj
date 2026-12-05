import { LuPlus, LuRotateCcw } from 'react-icons/lu';
import { Cover } from '../components/Cover';
import { useI18n } from '../context/I18nContext';
import { authors } from '../data/authors';
import { curatedCollections } from '../data/collections';
import { resetContent } from '../data/store';
import { isPlayable, works } from '../data/works';
import { Link } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnDanger, btnGhost, btnPrimary, PageHead, useConfirm } from './ui';

export function Overview() {
  useI18n(); // re-render on content changes
  const { session } = useAdmin();
  const confirm = useConfirm();
  const stats: [string, number, string][] = [
    ['Материалов', works.length, '/admin/works'],
    ['С аудио', works.filter(isPlayable).length, '/admin/works?audio=demo'],
    ['Авторов', authors.length, '/admin/authors'],
    ['Коллекций', curatedCollections.length, '/admin/collections'],
  ];
  const noAudio = works.filter((w) => !isPlayable(w));
  const missing = works.filter((w) => !w.title.ru || !w.title.en || !w.short.ru || !w.short.en);
  const recent = [...works].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 5);

  return (
    <>
      <PageHead
        title="Обзор"
        sub="Всё, что есть на сайте, — в одном месте."
        actions={
          <>
            <Link to="/admin/works/new" className={btnPrimary}>
              <LuPlus size={16} /> Добавить материал
            </Link>
            <Link to="/admin/collections/new" className={btnGhost}>
              <LuPlus size={16} /> Коллекция
            </Link>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, n, to]) => (
          <Link key={label} to={to} className="rounded-xl border border-cream/10 bg-graphite p-5 transition-colors hover:border-cream/30">
            <p className="font-serif text-[2.6rem] leading-none tabular-nums">{n}</p>
            <p className="mt-2 text-sm text-cream/55">{label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm text-cream/50">Недавно добавленные</h2>
          <ul className="divide-y divide-cream/10 rounded-xl border border-cream/10">
            {recent.map((w) => (
              <li key={w.id}>
                <Link to={`/admin/works/${w.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-cream/5">
                  <div className="w-8 shrink-0"><Cover uid={`ov-${w.id}`} spec={w.cover} bare label="" /></div>
                  <span className="min-w-0 flex-1 truncate">{w.title.tg}</span>
                  <span className="text-[0.78rem] tabular-nums text-cream/45">{w.addedAt}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 text-sm text-cream/50">Требует внимания</h2>
          <ul className="space-y-2 text-[0.92rem]">
            <li className="rounded-xl border border-cream/10 px-4 py-3">
              <span className="tabular-nums text-red-soft">{noAudio.length}</span> материалов без аудио — у них на сайте стоит «Аудио скоро».
            </li>
            <li className="rounded-xl border border-cream/10 px-4 py-3">
              <span className="tabular-nums text-red-soft">{missing.length}</span> материалов без перевода на русский или английский.
              {missing.length > 0 && (
                <span className="mt-1 block text-[0.8rem] text-cream/50">
                  {missing.slice(0, 4).map((w, i) => (
                    <span key={w.id}>
                      {i > 0 && ', '}
                      <Link to={`/admin/works/${w.id}`} className="underline decoration-cream/30 underline-offset-4 hover:text-cream">{w.title.tg}</Link>
                    </span>
                  ))}
                </span>
              )}
            </li>
          </ul>
        </section>
      </div>

      <section className="mt-14 border-t border-cream/10 pt-6">
        <h2 className="text-sm text-cream/50">Отменить все правки</h2>
        <p className="mt-1 max-w-xl text-sm text-cream/55">Вернуть каталог, авторов, коллекции, главную и тексты к исходному виду — каким его собрали из загруженных записей. Пригодится, если что-то сломалось после правок.</p>
        <button
          type="button"
          className={`${btnDanger} mt-4`}
          onClick={async () => {
            if (await confirm('Все изменения, сделанные в панели, будут удалены, и сайт вернётся к исходному каталогу. Отменить это нельзя.', 'Сбросить всё')) {
              await resetContent(session.token);
            }
          }}
        >
          <LuRotateCcw size={16} /> Сбросить все правки
        </button>
      </section>
    </>
  );
}
