import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { LuCheck, LuChevronDown, LuDownload, LuRefreshCw, LuSearch, LuX } from 'react-icons/lu';
import { API_URL, IS_DEMO } from '../config';
import { useI18n } from '../context/I18nContext';
import { DEFAULT_PAY, type PaySettings } from '../data/pay';
import { home } from '../data/store';
import { workById, works } from '../data/works';
import { useAdmin } from './AdminApp';
import { PromosAdmin } from './PromosAdmin';
import { btnDanger, btnGhost, btnPrimary, Field, input, PageHead, Toggle, useConfirm } from './ui';

interface U { id: string; phone: string; telegram?: { username: string }; firstName: string; lastName: string; accessUntil: number; books?: Record<string, number>; createdAt: number; lastSeen?: number; paidTotal?: number; paidCount?: number; claims?: number }
interface P { id: string; workId?: string; workIds?: string[]; promo?: string; fullPrice?: number; days: number; amount: number; comment: string; status: string; createdAt: number; decidedAt?: number; user: U | null }

const dt = (ms?: number) => (ms ? new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const d = (ms?: number) => (ms ? new Date(ms).toLocaleDateString('ru-RU') : '—');
const phone = (p: string) => (p ? `+${p}` : 'Telegram');
const bookName = (id?: string) => {
  if (!id) return '';
  const [w, c] = id.split('/');
  const work = workById(w);
  const ch = c ? work?.chapters.find((x) => x.id === c) : undefined;
  return ch ? `${work?.title.tg ?? w}: ${ch.title.tg}` : work?.title.tg ?? id;
};
const what = (x: P) => (x.workId?.includes('/') ? `выпуск «${bookName(x.workId)}», ${x.days > 0 ? `${x.days} дней` : 'навсегда'}` : x.workIds ? `${x.workIds.length} на выбор (${x.workIds.map(bookName).join(', ')}), ${x.days} дней` : x.workId ? `книга «${bookName(x.workId)}», ${x.days > 0 ? `${x.days} дней` : 'навсегда'}` : `все книги, ${x.days} дней`);
const ownedBooks = (u: U) => Object.entries(u.books ?? {}).filter(([, until]) => until > Date.now()).map(([id]) => bookName(id));
const hasAny = (u: U) => u.accessUntil > Date.now() || ownedBooks(u).length > 0;
const STATUS: Record<string, string> = { pending: 'Ждёт проверки', confirmed: 'Подтверждена', rejected: 'Отклонена', cancelled: 'Отменена пользователем' };

/** Calls the listener-accounts admin API on the Railway server. */
function useApi() {
  const { session } = useAdmin();
  return useCallback(
    async (path: string, body?: unknown) => {
      const r = await fetch(`${API_URL}${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error || String(r.status));
      return r.json();
    },
    [session.token],
  );
}

function Settings() {
  useI18n();
  const { save } = useAdmin();
  const saved: PaySettings = { ...DEFAULT_PAY, ...(home.pay ?? {}) };
  const [s, setS] = useState<PaySettings>(() => structuredClone(saved));
  const dirty = JSON.stringify(s) !== JSON.stringify(saved) || saved.plans.length > 0;
  const set = (patch: Partial<PaySettings>) => setS({ ...s, ...patch });
  const problems = [
    s.enabled && !s.number.trim() && 'Укажите номер для перевода',
    s.enabled && !(s.bookEnabled && s.bookPrice > 0) && !(s.bundleEnabled && s.bundlePrice > 0) && 'Включите покупку одной книги или набор и укажите цену',
    s.bundleEnabled && (s.bundleSize < 1 || s.bundleDays < 1 || s.bundlePrice <= 0) && 'Для набора на выбор укажите количество, цену и дни',
  ].filter(Boolean) as string[];

  return (
    <section className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-[1.35rem]">Настройки оплаты</h2>
        <Toggle checked={s.enabled} onChange={(v) => set({ enabled: v })} label={s.enabled ? 'Платный доступ включён' : 'Платный доступ выключен — всё бесплатно'} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <Field label="Бесплатных частей в каждой книге" hint="Сколько первых частей книги можно слушать без покупки. 0 — ни одной.">
            <input className={input} type="number" min={0} max={50} value={s.freeParts} onChange={(e) => set({ freeParts: Math.max(0, Number(e.target.value) || 0) })} />
          </Field>
          <div className="rounded-lg border border-cream/10 p-4">
            <p className="mb-2 text-[0.8rem] text-cream/60">Платные программы (продаются по гостям). Остальные программы бесплатны.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {works.filter((w) => w.type === 'podcast').map((w) => (
                <Toggle key={w.id} checked={s.paidPrograms.includes(w.id)} onChange={(v) => set({ paidPrograms: v ? [...s.paidPrograms, w.id] : s.paidPrograms.filter((x) => x !== w.id) })} label={w.title.tg} />
              ))}
            </div>
          {s.paidPrograms.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-cream/50">
              Один гость:
              <input className={input} style={{ width: '6.0rem' }} type="number" min={0} value={s.episodePrice} onChange={(e) => set({ episodePrice: Number(e.target.value) || 0 })} aria-label="Цена выпуска" />
              сомони на
              <input className={input} style={{ width: '5.0rem' }} type="number" min={1} value={s.episodeDays} onChange={(e) => set({ episodeDays: Number(e.target.value) || 0 })} aria-label="Дней доступа к выпуску" />
              дней, бесплатно слушать первые
              <input className={input} style={{ width: '5.0rem' }} type="number" min={0} value={s.episodePreviewSec} onChange={(e) => set({ episodePreviewSec: Math.max(0, Number(e.target.value) || 0) })} aria-label="Секунд бесплатно" />
              секунд
            </div>
          )}
          </div>
          <div className="rounded-lg border border-cream/10 p-4">
            <Toggle checked={s.bookEnabled} onChange={(v) => set({ bookEnabled: v })} label="Можно купить по одной (книгу или гостя)" />
            {s.bookEnabled && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <input className={input} style={{ width: '7.0rem' }} type="number" min={0} value={s.bookPrice} onChange={(e) => set({ bookPrice: Number(e.target.value) || 0 })} aria-label="Цена одной книги" />
                <span className="text-sm text-cream/50">сомони за книгу, доступ</span>
                <select className={input} style={{ width: '10.0rem' }} value={s.bookDays} onChange={(e) => set({ bookDays: Number(e.target.value) })} aria-label="Срок доступа к книге">
                  <option value={30}>на 30 дней</option>
                  <option value={0}>навсегда</option>
                  <option value={90}>на 90 дней</option>
                  <option value={365}>на год</option>
                </select>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-cream/10 p-4">
            <Toggle checked={s.bundleEnabled} onChange={(v) => set({ bundleEnabled: v })} label="Набор на выбор (человек сам отмечает галочками)" />
            {s.bundleEnabled && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-cream/50">
                <input className={input} style={{ width: '5.0rem' }} type="number" min={1} value={s.bundleSize} onChange={(e) => set({ bundleSize: Number(e.target.value) || 0 })} aria-label="Сколько материалов" />
                материалов за
                <input className={input} style={{ width: '6.0rem' }} type="number" min={0} value={s.bundlePrice} onChange={(e) => set({ bundlePrice: Number(e.target.value) || 0 })} aria-label="Цена набора" />
                сомони на
                <input className={input} style={{ width: '5.0rem' }} type="number" min={1} value={s.bundleDays} onChange={(e) => set({ bundleDays: Number(e.target.value) || 0 })} aria-label="Дней" />
                дней
              </div>
            )}
          </div>
        </div>
        <div className="space-y-5">
          <Field label="Банк или кошелёк" hint="Показывается слушателю рядом с номером.">
            <input className={input} value={s.bank} onChange={(e) => set({ bank: e.target.value })} placeholder="Алиф" />
          </Field>
          <Field label="Номер для перевода">
            <input className={input} value={s.number} onChange={(e) => set({ number: e.target.value })} placeholder="+992 …" />
          </Field>
          <Field label="Имя получателя (необязательно)" hint="Чтобы человек видел, что переводит правильному адресату.">
            <input className={input} value={s.holder} onChange={(e) => set({ holder: e.target.value })} />
          </Field>
          <Field label="Ссылка на картинку QR-кода (необязательно)">
            <input className={input} value={s.qr} onChange={(e) => set({ qr: e.target.value })} placeholder="https://…" />
          </Field>
        </div>
      </div>

      {problems.length > 0 && <ul className="mt-5 space-y-1 text-sm text-red-soft">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      <div className="mt-6 flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={!dirty || problems.length > 0} onClick={() => save((c) => void (c.home = { ...c.home, pay: { ...s, plans: [] } }), 'Настройки оплаты сохранены')}>
          Сохранить настройки
        </button>
        {dirty && <span className="text-[0.8rem] text-cream/50">Есть несохранённые изменения</span>}
      </div>
    </section>
  );
}

export function PaymentsAdmin() {
  const api = useApi();
  const confirm = useConfirm();
  const [payments, setPayments] = useState<P[]>([]);
  const [users, setUsers] = useState<U[]>([]);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'none'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (IS_DEMO) return;
    setBusy(true);
    try {
      const [a, b] = await Promise.all([api('/api/admin/payments'), api('/api/admin/users')]);
      setPayments(a.payments);
      setUsers(b.users);
      setErr('');
    } catch (e) {
      setErr(`Не удалось загрузить данные с сервера (${(e as Error).message}).`);
    } finally {
      setBusy(false);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);

  const decide = async (x: P, action: 'confirm' | 'reject') => {
    const who = x.user ? `${x.user.firstName} ${x.user.lastName}` : 'пользователь';
    const text = action === 'confirm'
      ? `Подтвердить оплату ${x.amount} сомони от «${x.comment}»? ${who} получит доступ: ${what(x)}.`
      : `Отклонить заявку «${x.comment}» на ${x.amount} сомони? Доступ не откроется.`;
    if (!(await confirm(text, action === 'confirm' ? 'Подтвердить' : 'Отклонить'))) return;
    try {
      await api(`/api/admin/payments/${x.id}`, { action });
      await load();
    } catch (e) {
      setErr(`Не получилось: ${(e as Error).message}`);
    }
  };

  const userAction = async (u: U, body: Record<string, unknown>, text: string, ok: string) => {
    if (!(await confirm(text, ok))) return;
    try {
      await api(`/api/admin/users/${u.id}`, body);
      await load();
    } catch (e) {
      setErr(`Не получилось: ${(e as Error).message}`);
    }
  };
  const resetPassword = async (u: U) => {
    const pw = window.prompt(`Новый пароль для ${u.firstName} ${u.lastName} (не меньше 6 символов). Сообщите его человеку сами.`);
    if (!pw) return;
    if (pw.length < 6) return setErr('Пароль слишком короткий: нужно не меньше 6 символов.');
    try {
      await api(`/api/admin/users/${u.id}`, { password: pw });
      setErr('');
    } catch (e) {
      setErr(`Не получилось: ${(e as Error).message}`);
    }
  };

  const pending = payments.filter((x) => x.status === 'pending');
  const history = payments.filter((x) => x.status !== 'pending').slice(0, 30);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const digits = s.replace(/\D/g, '');
    const byText = s ? users.filter((u) => `${u.firstName} ${u.lastName}`.toLowerCase().includes(s) || (digits.length > 2 && u.phone.includes(digits))) : users;
    return byText.filter((u) => (filter === 'all' ? true : filter === 'active' ? hasAny(u) : !hasAny(u)));
  }, [users, q, filter]);
  const exportCsv = () => {
    const rows = [['Имя', 'Фамилия', 'Телефон', 'Подписка до', 'Книги', 'Оплачено, сомони', 'Оплат', 'Регистрация', 'Последний визит']];
    for (const u of users) rows.push([u.firstName, u.lastName, phone(u.phone), u.accessUntil > Date.now() ? d(u.accessUntil) : '', ownedBooks(u).join('; '), String(u.paidTotal ?? 0), String(u.paidCount ?? 0), dt(u.createdAt), u.lastSeen ? dt(u.lastSeen) : '']);
    const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `sado-khona-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const active = users.filter(hasAny).length;
  const revenue = users.reduce((n, u) => n + (u.paidTotal ?? 0), 0);

  return (
    <>
      <PageHead
        title="Оплата и слушатели"
        sub="Человек переводит деньги на ваш номер и пишет в комментарии имя и фамилию. Сверьте перевод в банке и подтвердите заявку."
        actions={!IS_DEMO && <button type="button" className={btnGhost} onClick={load} disabled={busy}><LuRefreshCw size={15} /> Обновить</button>}
      />
      <Settings />

      {IS_DEMO ? (
        <p className="mt-8 text-cream/55">Заявки и слушатели появятся, когда сайт подключён к серверу Railway.</p>
      ) : (
        <>
          {err && <p role="alert" className="mt-6 text-sm text-red-soft">{err}</p>}

          <section className="mt-10">
            <h2 className="font-serif text-[1.35rem]">Заявки на проверку <span className="text-cream/40">{pending.length}</span></h2>
            {pending.length === 0 ? (
              <p className="mt-3 text-sm text-cream/50">Новых заявок нет.</p>
            ) : (
              <ul className="mt-4 divide-y divide-cream/10 rounded-xl border border-cream/10">
                {pending.map((x) => (
                  <li key={x.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-lg">«{x.comment}» — {x.amount} сомони{x.promo && <span className="ml-2 text-sm text-cream/50">промокод {x.promo}, без скидки {x.fullPrice}</span>}</p>
                      <p className="text-[0.8rem] text-cream/55">{x.user ? phone(x.user.phone) : ''} · {what(x)} · заявка {dt(x.createdAt)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className={btnPrimary} onClick={() => decide(x, 'confirm')}><LuCheck size={15} /> Подтвердить</button>
                      <button type="button" className={btnDanger} onClick={() => decide(x, 'reject')}><LuX size={15} /> Отклонить</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <PromosAdmin />

          <section className="mt-10">
            <h2 className="font-serif text-[1.35rem]">Подписчики</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[['Зарегистрировано', users.length], ['С доступом сейчас', active], ['Без доступа', users.length - active], ['Получено всего', `${revenue} сом.`]].map(([k, v]) => (
                <div key={k as string} className="rounded-lg bg-cream/[0.05] px-4 py-3">
                  <p className="text-[0.75rem] text-cream/50">{k}</p>
                  <p className="mt-1 font-serif text-2xl tabular-nums">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex rounded-lg border border-cream/15 p-0.5 text-sm" role="tablist">
                {([['all', 'Все'], ['active', 'С доступом'], ['none', 'Без доступа']] as const).map(([k, v]) => (
                  <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`h-8 rounded-md px-3 ${filter === k ? 'bg-cream text-ink' : 'text-cream/70 hover:text-cream'}`}>{v}</button>
                ))}
              </div>
              <label className="relative block w-full sm:w-64">
                <LuSearch size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/40" />
                <input className={`${input} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Имя или номер" aria-label="Поиск подписчика" />
              </label>
              <button type="button" className={`${btnGhost} sm:ml-auto`} onClick={exportCsv} disabled={!users.length}><LuDownload size={15} /> Скачать список (Excel)</button>
            </div>
            <div className="mt-4 overflow-x-auto rounded-xl border border-cream/10">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="text-left text-[0.75rem] text-cream/50">
                  <tr className="border-b border-cream/10">
                    <th className="px-4 py-3 font-normal">Имя</th>
                    <th className="px-4 py-3 font-normal">Номер</th>
                    <th className="px-4 py-3 font-normal">Доступ</th>
                    <th className="px-4 py-3 font-normal">Оплачено</th>
                    <th className="px-4 py-3 font-normal">Регистрация</th>
                    <th className="px-4 py-3 font-normal">Был на сайте</th>
                    <th className="px-4 py-3 font-normal" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => {
                    const on = u.accessUntil > Date.now();
                    const books = ownedBooks(u);
                    const isOpen = open === u.id;
                    const mine = payments.filter((x) => x.user?.id === u.id);
                    return (
                      <Fragment key={u.id}>
                        <tr className={`border-b border-cream/5 ${isOpen ? 'bg-cream/[0.04]' : 'hover:bg-cream/[0.02]'}`}>
                          <td className="px-4 py-3">
                            <button type="button" onClick={() => setOpen(isOpen ? null : u.id)} className="inline-flex items-center gap-2 text-left hover:underline hover:underline-offset-4" aria-expanded={isOpen}>
                              <LuChevronDown size={14} className={`shrink-0 text-cream/40 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                              {u.firstName} {u.lastName}
                            </button>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-cream/70">{u.phone ? phone(u.phone) : `Telegram${u.telegram?.username ? ` @${u.telegram.username}` : ''}`}</td>
                          <td className="px-4 py-3 text-[0.82rem]">
                            {on && <span className="block text-cream">Все книги до {d(u.accessUntil)}</span>}
                            {books.length > 0 && <span className="block text-cream/75">{books.length === 1 ? books[0] : `${books.length} книг`}</span>}
                            {!on && !books.length && <span className="text-cream/35">нет</span>}
                          </td>
                          <td className="px-4 py-3 tabular-nums">{u.paidTotal ? `${u.paidTotal} сом. (${u.paidCount})` : <span className="text-cream/35">—</span>}</td>
                          <td className="px-4 py-3 tabular-nums text-cream/50">{d(u.createdAt)}</td>
                          <td className="px-4 py-3 tabular-nums text-cream/50">{u.lastSeen ? d(u.lastSeen) : '—'}</td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              {on && <button type="button" className={`${btnGhost} h-8 px-3 text-[0.8rem]`} onClick={() => userAction(u, { revoke: true }, `Закрыть доступ ко всем книгам для ${u.firstName} ${u.lastName}?`, 'Закрыть')}>Закрыть</button>}
                              <button type="button" className={`${btnGhost} h-8 px-3 text-[0.8rem]`} onClick={() => resetPassword(u)}>Новый пароль</button>
                            </div>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="border-b border-cream/10 bg-cream/[0.04]">
                            <td colSpan={7} className="px-4 pb-5 pt-1">
                              <div className="grid grid-cols-1 gap-6 pl-6 md:grid-cols-3">
                                <dl className="space-y-1.5 text-[0.82rem]">
                                  <div><dt className="inline text-cream/45">Имя и фамилия: </dt><dd className="inline">{u.firstName} {u.lastName}</dd></div>
                                  <div><dt className="inline text-cream/45">Телефон: </dt><dd className="inline tabular-nums">{phone(u.phone)}</dd></div>
                                  <div><dt className="inline text-cream/45">Регистрация: </dt><dd className="inline tabular-nums">{dt(u.createdAt)}</dd></div>
                                  <div><dt className="inline text-cream/45">Последний визит: </dt><dd className="inline tabular-nums">{u.lastSeen ? dt(u.lastSeen) : '—'}</dd></div>
                                  <div><dt className="inline text-cream/45">Все книги: </dt><dd className="inline">{on ? `до ${d(u.accessUntil)}` : 'нет'}</dd></div>
                                  <div><dt className="inline text-cream/45">Оплачено: </dt><dd className="inline">{u.paidTotal ?? 0} сомони, оплат: {u.paidCount ?? 0}</dd></div>
                                </dl>
                                <div>
                                  <p className="mb-1.5 text-[0.75rem] text-cream/45">Открытые книги</p>
                                  {Object.entries(u.books ?? {}).length ? (
                                    <ul className="space-y-1 text-[0.82rem]">
                                      {(Object.entries(u.books ?? {}) as [string, number][]).map(([id, until]) => (
                                        <li key={id} className={until > Date.now() ? '' : 'text-cream/35 line-through'}>
                                          {bookName(id)} <span className="text-cream/45">· {until > Date.UTC(2099, 0, 1) ? 'навсегда' : `до ${d(until)}`}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : <p className="text-[0.82rem] text-cream/35">—</p>}
                                </div>
                                <div>
                                  <p className="mb-1.5 text-[0.75rem] text-cream/45">Заявки на оплату</p>
                                  {mine.length ? (
                                    <ul className="space-y-1 text-[0.82rem]">
                                      {mine.map((x) => (
                                        <li key={x.id}>
                                          <span className="tabular-nums text-cream/50">{d(x.createdAt)}</span> · {x.amount} сом. · {what(x)} · <span className={x.status === 'confirmed' ? 'text-cream' : 'text-cream/45'}>{STATUS[x.status]}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : <p className="text-[0.82rem] text-cream/35">—</p>}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  {shown.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-cream/45">{users.length ? 'Никого не найдено.' : 'Пока никто не зарегистрировался.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {history.length > 0 && (
            <section className="mt-10">
              <h2 className="font-serif text-[1.35rem]">История заявок</h2>
              <ul className="mt-4 divide-y divide-cream/5 text-sm">
                {history.map((x) => (
                  <li key={x.id} className="flex flex-wrap gap-x-4 py-2.5">
                    <span className="w-36 tabular-nums text-cream/50">{dt(x.decidedAt ?? x.createdAt)}</span>
                    <span className="flex-1">«{x.comment}» — {x.amount} сомони, {what(x)}{x.promo ? ` · промокод ${x.promo}` : ''}</span>
                    <span className={x.status === 'confirmed' ? 'text-cream' : 'text-cream/45'}>{STATUS[x.status] ?? x.status}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
