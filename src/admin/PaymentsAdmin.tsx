import { useCallback, useEffect, useMemo, useState } from 'react';
import { LuCheck, LuPlus, LuRefreshCw, LuSearch, LuTrash2, LuX } from 'react-icons/lu';
import { API_URL, IS_DEMO } from '../config';
import { useI18n } from '../context/I18nContext';
import { DEFAULT_PAY, type PaySettings } from '../data/pay';
import { home } from '../data/store';
import { useAdmin } from './AdminApp';
import { btnDanger, btnGhost, btnPrimary, Field, input, PageHead, Toggle, useConfirm } from './ui';

interface U { id: string; phone: string; firstName: string; lastName: string; accessUntil: number; createdAt: number; lastSeen?: number }
interface P { id: string; days: number; amount: number; comment: string; status: string; createdAt: number; decidedAt?: number; user: U | null }

const dt = (ms?: number) => (ms ? new Date(ms).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const d = (ms?: number) => (ms ? new Date(ms).toLocaleDateString('ru-RU') : '—');
const phone = (p: string) => `+${p}`;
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
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const set = (patch: Partial<PaySettings>) => setS({ ...s, ...patch });
  const plans = s.plans;
  const setPlan = (i: number, patch: Partial<PaySettings['plans'][number]>) => set({ plans: plans.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const problems = [
    s.enabled && !s.number.trim() && 'Укажите номер для перевода',
    s.enabled && !plans.some((p) => p.price > 0 && p.days > 0) && 'Добавьте хотя бы одну подписку с ценой',
  ].filter(Boolean) as string[];

  return (
    <section className="rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-serif text-[1.35rem]">Настройки оплаты</h2>
        <Toggle checked={s.enabled} onChange={(v) => set({ enabled: v })} label={s.enabled ? 'Платный доступ включён' : 'Платный доступ выключен — всё бесплатно'} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <Field label="Бесплатных частей в каждой книге" hint="Сколько первых частей можно слушать без подписки. 0 — ни одной.">
            <input className={input} type="number" min={0} max={50} value={s.freeParts} onChange={(e) => set({ freeParts: Math.max(0, Number(e.target.value) || 0) })} />
          </Field>
          <Toggle checked={s.freePodcasts} onChange={(v) => set({ freePodcasts: v })} label="Программы (Пресс-клуб и др.) бесплатно" />
          <div>
            <p className="mb-2 text-[0.8rem] text-cream/60">Подписки</p>
            <div className="space-y-2">
              {plans.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2">
                  <input className={`${input} w-24`} type="number" min={1} value={p.days} onChange={(e) => setPlan(i, { days: Number(e.target.value) || 0 })} aria-label="Дней" />
                  <span className="text-sm text-cream/50">дней за</span>
                  <input className={`${input} w-28`} type="number" min={0} value={p.price} onChange={(e) => setPlan(i, { price: Number(e.target.value) || 0 })} aria-label="Цена" />
                  <span className="text-sm text-cream/50">сомони</span>
                  {plans.length > 1 && (
                    <button type="button" className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-cream/50 hover:bg-cream/10 hover:text-cream" onClick={() => set({ plans: plans.filter((_, j) => j !== i) })} aria-label="Удалить подписку">
                      <LuTrash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" className={`${btnGhost} mt-3`} onClick={() => set({ plans: [...plans, { id: `p${Date.now().toString(36)}`, days: 90, price: 0 }] })}>
              <LuPlus size={15} /> Добавить подписку
            </button>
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
        <button type="button" className={btnPrimary} disabled={!dirty || problems.length > 0} onClick={() => save((c) => void (c.home = { ...c.home, pay: s }), 'Настройки оплаты сохранены')}>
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
      ? `Подтвердить оплату ${x.amount} сомони от «${x.comment}»? ${who} получит доступ на ${x.days} дней.`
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
    return s ? users.filter((u) => `${u.firstName} ${u.lastName}`.toLowerCase().includes(s) || (digits.length > 2 && u.phone.includes(digits))) : users;
  }, [users, q]);
  const active = users.filter((u) => u.accessUntil > Date.now()).length;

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
                      <p className="font-serif text-lg">«{x.comment}» — {x.amount} сомони</p>
                      <p className="text-[0.8rem] text-cream/55">{x.user ? phone(x.user.phone) : ''} · {x.days} дней · заявка {dt(x.createdAt)}</p>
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

          <section className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-serif text-[1.35rem]">
                Слушатели <span className="text-cream/40">{users.length}</span>
                <span className="ml-3 text-sm text-cream/50">с подпиской: {active}</span>
              </h2>
              <label className="relative block w-full sm:w-64">
                <LuSearch size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cream/40" />
                <input className={`${input} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Имя или номер" aria-label="Поиск слушателя" />
              </label>
            </div>
            <div className="mt-4 overflow-x-auto rounded-xl border border-cream/10">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-[0.75rem] text-cream/50">
                  <tr className="border-b border-cream/10">
                    <th className="px-4 py-3 font-normal">Имя</th>
                    <th className="px-4 py-3 font-normal">Номер</th>
                    <th className="px-4 py-3 font-normal">Подписка до</th>
                    <th className="px-4 py-3 font-normal">Регистрация</th>
                    <th className="px-4 py-3 font-normal" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => {
                    const on = u.accessUntil > Date.now();
                    return (
                      <tr key={u.id} className="border-b border-cream/5 last:border-0">
                        <td className="px-4 py-3">{u.firstName} {u.lastName}</td>
                        <td className="px-4 py-3 tabular-nums text-cream/70">{phone(u.phone)}</td>
                        <td className={`px-4 py-3 tabular-nums ${on ? 'text-cream' : 'text-cream/40'}`}>{on ? d(u.accessUntil) : 'нет'}</td>
                        <td className="px-4 py-3 tabular-nums text-cream/50">{d(u.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button type="button" className={`${btnGhost} h-8 px-3 text-[0.8rem]`} onClick={() => userAction(u, { grantDays: 30 }, `Дать ${u.firstName} ${u.lastName} доступ ещё на 30 дней без заявки?`, 'Дать доступ')}>+30 дней</button>
                            {on && <button type="button" className={`${btnGhost} h-8 px-3 text-[0.8rem]`} onClick={() => userAction(u, { revoke: true }, `Закрыть доступ для ${u.firstName} ${u.lastName}?`, 'Закрыть')}>Закрыть</button>}
                            <button type="button" className={`${btnGhost} h-8 px-3 text-[0.8rem]`} onClick={() => resetPassword(u)}>Новый пароль</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {shown.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-cream/45">{users.length ? 'Никого не найдено.' : 'Пока никто не зарегистрировался.'}</td></tr>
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
                    <span className="flex-1">«{x.comment}» — {x.amount} сомони, {x.days} дней</span>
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
