import { type FormEvent, useEffect, useState } from 'react';
import { LuCheck, LuCopy, LuLock, LuLogOut, LuUser } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { pay, type PayPlan } from '../data/pay';
import { workById } from '../data/works';
import {
  ACCOUNTS_AVAILABLE, AccountError, cancelClaim, claimPayment, hasAccess, login, logout, refresh, register, useAccount,
} from '../lib/account';
import { fill } from '../lib/format';
import { useMeta } from '../hooks/useMeta';
import { Link, useLocation } from '../lib/router';

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('ru-RU');
const fmtPhone = (p: string) => (p.startsWith('992') && p.length === 12 ? `+992 ${p.slice(3, 5)} ${p.slice(5, 8)} ${p.slice(8, 10)} ${p.slice(10)}` : `+${p}`);

function useErr() {
  const { t } = useI18n();
  return (e: unknown) => {
    const code = e instanceof AccountError ? e.message : 'server';
    const p = t.profile;
    return (
      {
        'bad-credentials': p.errBadCredentials, 'phone-taken': p.errPhoneTaken, 'bad-phone': p.errBadPhone, 'short-password': p.errShortPassword,
        'name-required': p.errName, 'too-many-attempts': p.errTooMany, network: p.errNetwork, 'already-pending': p.errPending,
      } as Record<string, string>
    )[code] ?? p.errGeneric;
  };
}

function AuthForm() {
  const { t } = useI18n();
  const p = t.profile;
  const errText = useErr();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [f, setF] = useState({ phone: '', password: '', firstName: '', lastName: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => {
    setF({ ...f, [k]: e.target.value });
    setErr('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.phone.replace(/\D/g, '').length < 9) return setErr(p.errBadPhone);
    if (f.password.length < 6) return setErr(p.errShortPassword);
    if (mode === 'register' && (!f.firstName.trim() || !f.lastName.trim())) return setErr(p.errName);
    setBusy(true);
    try {
      if (mode === 'register') await register(f.phone, f.password, f.firstName, f.lastName);
      else await login(f.phone, f.password);
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };

  const label = 'mb-1.5 block text-[0.8rem] text-cream/60';
  return (
    <form onSubmit={submit} noValidate className="max-w-md">
      <div className="mb-8 flex gap-6 border-b border-cream/15" role="tablist">
        {(['register', 'login'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => (setMode(m), setErr(''))}
            className={`-mb-px border-b-2 pb-3 font-serif text-[1.35rem] ${mode === m ? 'border-red-soft text-cream' : 'border-transparent text-cream/45 hover:text-cream/75'}`}
          >
            {m === 'register' ? p.register : p.login}
          </button>
        ))}
      </div>
      <div className="space-y-5">
        <label className="block">
          <span className={label}>{p.phone}</span>
          <span className="relative block">
            <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[0.95rem] text-cream/50">+992</span>
            <input className="field pl-[4.2rem]" type="tel" inputMode="tel" autoComplete="tel" placeholder="93 123 45 67" value={f.phone} onChange={up('phone')} />
          </span>
        </label>
        <label className="block">
          <span className={label}>{p.password}</span>
          <input className="field" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={up('password')} />
          {mode === 'register' && <span className="mt-1.5 block text-[0.75rem] text-cream/40">{p.passwordHint}</span>}
        </label>
        {mode === 'register' && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <label className="block">
                <span className={label}>{p.firstName}</span>
                <input className="field" autoComplete="given-name" value={f.firstName} onChange={up('firstName')} />
              </label>
              <label className="block">
                <span className={label}>{p.lastName}</span>
                <input className="field" autoComplete="family-name" value={f.lastName} onChange={up('lastName')} />
              </label>
            </div>
            <p className="text-[0.8rem] leading-relaxed text-cream/50">{p.nameHint}</p>
          </>
        )}
      </div>
      {err && <p role="alert" className="mt-5 text-sm text-red-soft">{err}</p>}
      <button type="submit" className="btn-primary mt-7 w-full sm:w-auto" disabled={busy}>
        {mode === 'register' ? p.submitRegister : p.login}
      </button>
      {mode === 'login' && <p className="mt-6 text-[0.8rem] text-cream/45">{p.forgot}</p>}
    </form>
  );
}

function CopyLine({ value }: { value: string }) {
  const { t } = useI18n();
  const toast = useToast();
  return (
    <span className="flex items-center gap-3">
      <span className="font-serif text-[1.4rem] leading-tight">{value}</span>
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(value).then(() => toast(t.profile.copied), () => {})}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cream/20 text-cream/70 hover:border-cream hover:text-cream"
        aria-label={`${t.profile.copy}: ${value}`}
      >
        <LuCopy size={14} />
      </button>
    </span>
  );
}

function PayPanel() {
  const { t } = useI18n();
  const p = t.profile;
  const acc = useAccount();
  const errText = useErr();
  const settings = pay();
  const [plan, setPlan] = useState<PayPlan | null>(settings.plans[0] ?? null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = acc.payments.find((x) => x.status === 'pending');
  const last = acc.payments[0];
  const money = (n: number) => `${n} ${p.currency}`;

  if (!settings.enabled) return <p className="text-cream/60">{p.allFree}</p>;

  const act = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await fn();
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };

  if (pending) {
    return (
      <div className="rounded-xl border border-cream/15 p-6">
        <p className="font-serif text-xl">{fill(p.pending, { amount: money(pending.amount), d: fill(p.days, { n: pending.days }) })}</p>
        <button type="button" className="btn-ghost mt-5" disabled={busy} onClick={() => act(() => cancelClaim(pending.id))}>
          {p.cancel}
        </button>
        {err && <p className="mt-3 text-sm text-red-soft">{err}</p>}
      </div>
    );
  }

  const name = `${acc.user!.firstName} ${acc.user!.lastName}`;
  return (
    <div>
      {last?.status === 'confirmed' && last.decidedAt && Date.now() - last.decidedAt < 3 * 86400000 && (
        <p className="mb-6 flex items-center gap-2 text-[0.95rem] text-cream"><LuCheck className="text-red-soft" /> {p.confirmed}</p>
      )}
      {last?.status === 'rejected' && <p className="mb-6 text-[0.95rem] text-red-soft">{p.rejected}</p>}

      <h2 className="text-sm text-cream/50">{p.choosePlan}</h2>
      <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={p.choosePlan}>
        {settings.plans.filter((x) => x.price > 0 && x.days > 0).map((x) => (
          <button
            key={x.id}
            type="button"
            role="radio"
            aria-checked={plan?.id === x.id}
            onClick={() => setPlan(x)}
            className={`rounded-xl border px-5 py-3 text-left ${plan?.id === x.id ? 'border-cream bg-cream text-ink' : 'border-cream/20 hover:border-cream/50'}`}
          >
            <span className="block font-serif text-[1.3rem]">{money(x.price)}</span>
            <span className={`text-[0.8rem] ${plan?.id === x.id ? 'text-ink/60' : 'text-cream/55'}`}>{fill(p.days, { n: x.days })}</span>
          </button>
        ))}
      </div>

      {plan && (
        <>
          <h2 className="mt-10 text-sm text-cream/50">{p.howToPay}</h2>
          <ol className="mt-4 space-y-6">
            <li className="border-t border-cream/10 pt-4">
              <p className="mb-2 text-[0.85rem] text-cream/60">1. {fill(p.step1, { amount: money(plan.price) })}{settings.bank ? ` (${settings.bank})` : ''}</p>
              {settings.number ? <CopyLine value={settings.number} /> : <span className="text-cream/40">—</span>}
              {settings.holder && <p className="mt-1 text-[0.8rem] text-cream/50">{p.holder}: {settings.holder}</p>}
              {settings.qr && <img src={settings.qr} alt="QR" className="mt-4 h-40 w-40 rounded-lg bg-paper object-contain p-2" />}
            </li>
            <li className="border-t border-cream/10 pt-4">
              <p className="mb-2 text-[0.85rem] text-cream/60">2. {p.step2}</p>
              <CopyLine value={name} />
            </li>
            <li className="border-t border-cream/10 pt-4">
              <p className="mb-3 text-[0.85rem] text-cream/60">3. {p.step3}</p>
              <button type="button" className="btn-red" disabled={busy || !settings.number} onClick={() => act(() => claimPayment(plan.id))}>
                {p.paid}
              </button>
              {err && <p role="alert" className="mt-3 text-sm text-red-soft">{err}</p>}
            </li>
          </ol>
        </>
      )}
    </div>
  );
}

export function AccountPage() {
  const { t, l } = useI18n();
  const p = t.profile;
  const acc = useAccount();
  const { query } = useLocation();
  const want = workById(query.get('w') ?? '');
  useMeta(`${p.title} — SADO-KHONA`, p.text);
  useEffect(() => {
    void refresh();
  }, []);
  const user = acc.user;
  const settings = pay();

  return (
    <div className="wrap pt-28 sm:pt-32">
      <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{p.title}</h1>

      {want && settings.enabled && !hasAccess() && (
        <p className="mt-6 flex max-w-2xl items-start gap-3 rounded-xl border border-red-soft/40 bg-red/15 px-5 py-4 text-[0.95rem]">
          <LuLock size={18} className="mt-0.5 shrink-0 text-red-soft" />
          <span>
            {p.lockedToast}: «{l(want.title)}». {settings.freeParts > 0 && <span className="text-cream/60">{p.freeParts}.</span>}
          </span>
        </p>
      )}

      {!ACCOUNTS_AVAILABLE ? (
        <div className="mt-12 max-w-xl border-t border-cream/15 pt-8">
          <p className="text-cream/65">{p.unavailable}</p>
          <Link to="/library" className="btn-primary mt-6">{p.toLibrary}</Link>
        </div>
      ) : !user ? (
        <div className="mt-12 grid grid-cols-1 gap-12 border-t border-cream/15 pt-10 lg:grid-cols-[1fr_1fr]">
          <AuthForm />
          <p className="max-w-sm text-cream/55 lg:pt-16">{p.text}</p>
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-12 border-t border-cream/15 pt-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-graphite font-serif text-lg">
                {(user.firstName[0] ?? '') + (user.lastName[0] ?? '') || <LuUser />}
              </span>
              <div className="min-w-0">
                <p className="truncate font-serif text-2xl">{user.firstName} {user.lastName}</p>
                <p className="text-sm tabular-nums text-cream/55">{fmtPhone(user.phone)}</p>
              </div>
            </div>
            <p className={`mt-6 text-[0.95rem] ${hasAccess() ? 'text-cream' : 'text-cream/55'}`}>
              {hasAccess() ? fill(p.accessUntil, { d: fmtDate(user.accessUntil) }) : settings.enabled ? p.noAccess : p.allFree}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/library" className="btn-ghost">{p.toLibrary}</Link>
              <button type="button" className="btn-ghost" onClick={logout}>
                <LuLogOut size={16} /> {p.logout}
              </button>
            </div>
          </div>
          {settings.enabled && <PayPanel />}
        </div>
      )}
    </div>
  );
}
