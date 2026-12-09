import { useCallback, useEffect, useState } from 'react';
import { LuCopy, LuPlus, LuShuffle, LuTrash2 } from 'react-icons/lu';
import { API_URL } from '../config';
import { works } from '../data/works';
import { useAdmin } from './AdminApp';
import { btnGhost, btnPrimary, Field, input, Toggle, useConfirm } from './ui';

/* Promo codes (temporary feature): free access or a percent off, for any purchase or one title. */
interface Promo {
  code: string;
  kind: 'free' | 'discount';
  percent: number;
  scope: string;
  maxUses: number;
  expiresAt: number;
  active: boolean;
  uses: { userId: string; at: number }[];
  createdAt: number;
}

const scopeName = (scope: string) => (scope === 'all' ? 'Любая покупка' : works.find((w) => w.id === scope)?.title.tg ?? scope);
const randomCode = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const ERR: Record<string, string> = {
  'bad-code': 'Промокод: от 3 до 24 букв или цифр, без пробелов.',
  'code-taken': 'Такой промокод уже есть.',
  'bad-percent': 'Скидка должна быть от 1 до 99%.',
  'bad-scope': 'Выберите, на что действует промокод.',
};

export function PromosAdmin() {
  const { session } = useAdmin();
  const confirm = useConfirm();
  const [list, setList] = useState<Promo[]>([]);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ code: '', kind: 'discount' as 'free' | 'discount', percent: 50, scope: 'all', maxUses: 0, until: '' });

  const api = useCallback(
    async (path: string, method = 'GET', body?: unknown) => {
      const r = await fetch(`${API_URL}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: body ? JSON.stringify(body) : undefined,
      });
      const d = r.status === 204 ? {} : await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d?.error || String(r.status));
      return d;
    },
    [session.token],
  );
  const load = useCallback(async () => {
    try {
      setList((await api('/api/admin/promos')).promos);
    } catch (e) {
      setErr(`Не удалось загрузить промокоды (${(e as Error).message}).`);
    }
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    setErr('');
    try {
      await api('/api/admin/promos', 'POST', {
        code: f.code, kind: f.kind, percent: f.percent, scope: f.scope, maxUses: f.maxUses,
        expiresAt: f.until ? new Date(`${f.until}T23:59:59`).getTime() : 0,
      });
      setF({ ...f, code: '' });
      await load();
    } catch (e) {
      setErr(ERR[(e as Error).message] ?? `Не получилось: ${(e as Error).message}`);
    }
  };
  const remove = async (p: Promo) => {
    if (!(await confirm(`Удалить промокод ${p.code}? Те, кто уже им воспользовался, сохранят свои покупки.`, 'Удалить'))) return;
    await api(`/api/admin/promos/${encodeURIComponent(p.code)}`, 'DELETE').catch(() => {});
    await load();
  };
  const toggle = async (p: Promo, active: boolean) => {
    await api(`/api/admin/promos/${encodeURIComponent(p.code)}`, 'POST', { active }).catch(() => {});
    await load();
  };

  const books = works.filter((w) => w.type !== 'podcast');
  const programs = works.filter((w) => w.type === 'podcast');

  return (
    <section className="mt-10">
      <h2 className="font-serif text-[1.35rem]">Промокоды</h2>
      <p className="mt-1 text-sm text-cream/50">Слушатель вводит промокод при покупке (поле необязательное). Бесплатный открывает сразу, скидка уменьшает сумму перевода.</p>

      <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-cream/10 bg-graphite/60 p-5 md:grid-cols-2 xl:grid-cols-3">
        <Field label="Промокод">
          <div className="flex gap-2">
            <input className={`${input} uppercase`} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/\s+/g, '') })} placeholder="Например, SADO50" />
            <button type="button" className={btnGhost} onClick={() => setF({ ...f, code: randomCode() })} aria-label="Придумать промокод" title="Придумать промокод">
              <LuShuffle size={15} />
            </button>
          </div>
        </Field>
        <Field label="Условие">
          <div className="flex gap-2">
            <select className={input} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as 'free' | 'discount' })}>
              <option value="discount">Скидка</option>
              <option value="free">Бесплатно</option>
            </select>
            {f.kind === 'discount' && (
              <span className="flex items-center gap-1.5">
                <input className={input} style={{ width: '5.5rem' }} type="number" min={1} max={99} value={f.percent} onChange={(e) => setF({ ...f, percent: Number(e.target.value) || 0 })} aria-label="Процент скидки" />
                <span className="text-cream/60">%</span>
              </span>
            )}
          </div>
        </Field>
        <Field label="На что действует">
          <select className={input} value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value })}>
            <option value="all">Любая покупка (книга, гость, набор)</option>
            <optgroup label="Программа (любой её гость)">
              {programs.map((w) => <option key={w.id} value={w.id}>{w.title.tg}</option>)}
            </optgroup>
            <optgroup label="Одна книга">
              {books.map((w) => <option key={w.id} value={w.id}>{w.title.tg}</option>)}
            </optgroup>
          </select>
        </Field>
        <Field label="Сколько человек могут использовать" hint="0 — без ограничения. Один человек — один раз.">
          <input className={input} type="number" min={0} value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: Math.max(0, Number(e.target.value) || 0) })} />
        </Field>
        <Field label="Действует до (необязательно)">
          <input className={input} type="date" value={f.until} onChange={(e) => setF({ ...f, until: e.target.value })} />
        </Field>
        <div className="flex items-end">
          <button type="button" className={btnPrimary} disabled={!f.code} onClick={create}>
            <LuPlus size={15} /> Добавить промокод
          </button>
        </div>
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-red-soft">{err}</p>}

      {list.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-cream/10">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-[0.75rem] text-cream/50">
              <tr className="border-b border-cream/10">
                <th className="px-4 py-3 font-normal">Промокод</th>
                <th className="px-4 py-3 font-normal">Условие</th>
                <th className="px-4 py-3 font-normal">На что</th>
                <th className="px-4 py-3 font-normal">Использован</th>
                <th className="px-4 py-3 font-normal">До</th>
                <th className="px-4 py-3 font-normal">Включён</th>
                <th className="px-4 py-3 font-normal" />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const expired = p.expiresAt > 0 && p.expiresAt < Date.now();
                return (
                  <tr key={p.code} className={`border-b border-cream/5 last:border-0 ${!p.active || expired ? 'text-cream/40' : ''}`}>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 font-medium tracking-wide">
                        {p.code}
                        <button type="button" onClick={() => navigator.clipboard?.writeText(p.code)} className="text-cream/40 hover:text-cream" aria-label={`Скопировать ${p.code}`}>
                          <LuCopy size={13} />
                        </button>
                      </span>
                    </td>
                    <td className="px-4 py-3">{p.kind === 'free' ? 'Бесплатно' : `Скидка ${p.percent}%`}</td>
                    <td className="px-4 py-3">{scopeName(p.scope)}</td>
                    <td className="px-4 py-3 tabular-nums">{p.uses.length}{p.maxUses > 0 ? ` из ${p.maxUses}` : ''}</td>
                    <td className="px-4 py-3 tabular-nums">{p.expiresAt ? new Date(p.expiresAt).toLocaleDateString('ru-RU') : '—'}{expired ? ' (истёк)' : ''}</td>
                    <td className="px-4 py-3"><Toggle hideLabel label={`Промокод ${p.code} включён`} checked={p.active} onChange={(v) => toggle(p, v)} /></td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => remove(p)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-cream/45 hover:bg-cream/10 hover:text-cream" aria-label={`Удалить ${p.code}`}>
                        <LuTrash2 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
