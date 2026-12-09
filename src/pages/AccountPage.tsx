import { type FormEvent, useEffect, useState } from 'react';
import { LuCheck, LuCopy, LuLock, LuLogOut, LuShoppingBag, LuUser } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useToast } from '../context/ToastContext';
import { isPaidPart, itemDays, itemOf, itemPrice, pay } from '../data/pay';
import { workById, works } from '../data/works';
import { normalize } from '../lib/format';
import {
  ACCOUNTS_AVAILABLE, AccountError, cancelClaim, checkTelegram, claimPayment, startTelegram, telegramConfig, previewPromo, type PromoPreview, hasAccess, lastPurchase, login, logout, openUntil, ownsItem, refresh, register, useAccount,
} from '../lib/account';
import { fill } from '../lib/format';
import { useMeta } from '../hooks/useMeta';
import { login as adminLogin } from '../admin/api';
import { Link, navigate, useLocation } from '../lib/router';

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('ru-RU');
const fmtPhone = (p: string) => (p.startsWith('992') && p.length === 12 ? `+992 ${p.slice(3, 5)} ${p.slice(5, 8)} ${p.slice(8, 10)} ${p.slice(10)}` : `+${p}`);

/** "Қиёмат" for a book, "Пресс-клуб — Name" for a programme episode. */
function useItemTitle() {
  const { l } = useI18n();
  return (key: string) => {
    const { work, chapter } = itemOf(key);
    if (!work) return key;
    return chapter ? `${l(work.title)} — ${l(chapter.title)}` : l(work.title);
  };
}

function useErr() {
  const { t } = useI18n();
  return (e: unknown) => {
    const code = e instanceof AccountError ? e.message : 'server';
    const p = t.profile;
    return (
      {
        'bad-credentials': p.errBadCredentials, 'phone-taken': p.errPhoneTaken, 'bad-phone': p.errBadPhone, 'short-password': p.errShortPassword,
        'name-required': p.errName, 'too-many-attempts': p.errTooMany, network: p.errNetwork, 'already-pending': p.errPending, 'promo-invalid': p.errPromoInvalid, 'promo-used': p.errPromoUsed, 'promo-not-for-this': p.errPromoNotFor,
      } as Record<string, string>
    )[code] ?? p.errGeneric;
  };
}

/** "Sign in with Telegram": the link is ready before the tap (no pop-up blockers), then the page waits for the bot. */
function TelegramLogin() {
  const { t } = useI18n();
  const p = t.profile;
  const [on, setOn] = useState(false);
  const [link, setLink] = useState<{ nonce: string; url: string; at: number } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [err, setErr] = useState('');
  const prepare = async () => {
    try {
      const d = await startTelegram();
      setLink({ ...d, at: Date.now() });
    } catch {
      setOn(false);
    }
  };
  useEffect(() => {
    void telegramConfig().then((c) => {
      setOn(c.enabled);
      if (c.enabled) void prepare();
    });
  }, []);
  // a link lives 10 minutes: renew it quietly before it runs out
  useEffect(() => {
    if (!link || waiting) return;
    const id = window.setTimeout(prepare, 8 * 60 * 1000);
    return () => window.clearTimeout(id);
  }, [link, waiting]);
  // after the tap: ask the server every 2 s, and at once when the listener comes back to this tab
  useEffect(() => {
    if (!waiting || !link) return;
    let stop = false;
    const check = async () => {
      const r = await checkTelegram(link.nonce);
      if (stop) return;
      if (r === 'expired') {
        setWaiting(false);
        setErr(p.tgExpired);
        void prepare();
      }
    };
    const id = window.setInterval(check, 2000);
    const onBack = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      stop = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
  }, [waiting, link]);
  if (!on) return null;
  return (
    <div className="mb-8">
      <a
        href={link?.url ?? '#'}
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={!link}
        onClick={(e) => {
          if (!link) return e.preventDefault();
          setErr('');
          setWaiting(true);
        }}
        className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#2AABEE] px-6 font-medium text-white transition-colors hover:bg-[#229ED9] sm:w-auto"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
          <path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2 1.4 11.7c-1-.3-1-1 .2-1.5l18.9-7.3c.9-.3 1.6.2 1.4 1.4Z" />
        </svg>
        {p.tgLogin}
      </a>
      {waiting && (
        <p role="status" className="mt-4 flex items-start gap-3 text-[0.92rem] text-cream/75">
          <span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#2AABEE]" />
          <span>
            {p.tgWaiting}{' '}
            {link && <a href={link.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-cream">{p.tgOpenAgain}</a>}
          </span>
        </p>
      )}
      {err && <p role="alert" className="mt-3 text-sm text-red-soft">{err}</p>}
      <div className="mt-8 flex items-center gap-4 text-[0.8rem] text-cream/40">
        <span className="h-px flex-1 bg-cream/15" />
        {p.or}
        <span className="h-px flex-1 bg-cream/15" />
      </div>
    </div>
  );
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

  // the administrator signs in through this same form with the admin login (letters, not a phone number)
  const isAdminLogin = mode === 'login' && /[a-zа-яё]/i.test(f.phone);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (isAdminLogin) {
      if (!f.password) return setErr(p.errBadCredentials);
      setBusy(true);
      try {
        await adminLogin(f.phone, f.password);
        navigate('/admin');
      } catch (x) {
        const code = (x as Error).message;
        setErr(code === 'too-many-attempts' ? p.errTooMany : code === 'bad-credentials' ? p.errBadCredentials : p.errGeneric);
      } finally {
        setBusy(false);
      }
      return;
    }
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
    <div className="max-w-md">
      <TelegramLogin />
    <form onSubmit={submit} noValidate>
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
            {!isAdminLogin && <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-[0.95rem] text-cream/50">+992</span>}
            <input
              className={`field placeholder:text-cream/20 ${isAdminLogin ? '' : 'pl-[4.2rem]'}`}
              type={mode === 'register' ? 'tel' : 'text'}
              inputMode={mode === 'register' ? 'tel' : undefined}
              autoComplete={mode === 'register' ? 'tel' : 'username'}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="000-000-000"
              value={f.phone}
              onChange={up('phone')}
            />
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
                <span className={label}>{p.firstName} <span className="text-red-soft" aria-hidden="true">*</span></span>
                <input className="field" required aria-required="true" autoComplete="given-name" value={f.firstName} onChange={up('firstName')} />
              </label>
              <label className="block">
                <span className={label}>{p.lastName} <span className="text-red-soft" aria-hidden="true">*</span></span>
                <input className="field" required aria-required="true" autoComplete="family-name" value={f.lastName} onChange={up('lastName')} />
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
    </div>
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

interface Option { key: string; planId: string; workId?: string; price: number; label: string; sub: string }

function PayPanel({ wantKey }: { wantKey?: string }) {
  const { t, l } = useI18n();
  const titleOf = useItemTitle();
  const p = t.profile;
  const acc = useAccount();
  const errText = useErr();
  const settings = pay();
  const termOf = (days: number) => (days > 0 ? fill(p.openFor, { n: days }) : p.forever);
  const options: Option[] = [
    ...(wantKey && settings.bookEnabled && itemPrice(wantKey) > 0 && !ownsItem(wantKey)
      ? [{ key: 'book', planId: 'book', workId: wantKey, price: itemPrice(wantKey), label: `${wantKey.includes('/') ? p.episodeOnly : p.bookOnly}: «${titleOf(wantKey).split(' — ').pop()}»`, sub: termOf(itemDays(wantKey)) }]
      : []),
    ...(settings.bundleEnabled && settings.bundlePrice > 0 && settings.bundleDays > 0 && settings.bundleSize > 0
      ? [{ key: 'bundle', planId: 'bundle', price: settings.bundlePrice, label: fill(p.bundle, { n: settings.bundleSize }), sub: fill(p.days, { n: settings.bundleDays }) }]
      : []),
  ];
  const [chosen, setChosen] = useState<string>(options[0]?.key ?? '');
  const plan = options.find((o) => o.key === chosen) ?? options[0] ?? null;
  // optional promo code; checked by the server for exactly this purchase, so it resets when the choice changes
  const [promoCode, setPromoCode] = useState('');
  const [promo, setPromo] = useState<PromoPreview | null>(null);
  const finalPrice = promo ? promo.price : plan?.price ?? 0;
  // titles for the "pick N" set: those with paid parts the listener does not own yet
  // everything that can go into the set: whole books, and single programme episodes (guests)
  const candidates: { key: string; title: string; kind: string }[] = works.flatMap((w) =>
    w.type === 'podcast'
      ? w.chapters.map((c, i) => ({ c, i })).filter(({ i }) => isPaidPart(w, i)).reverse().map(({ c }) => ({ key: `${w.id}/${c.id}`, title: l(c.title), kind: l(w.title) }))
      : w.chapters.some((_, i) => isPaidPart(w, i)) ? [{ key: w.id, title: l(w.title), kind: t.types[w.type] }] : [],
  );
  const [picked, setPicked] = useState<string[]>(wantKey && !ownsItem(wantKey) && candidates.some((x) => x.key === wantKey) ? [wantKey] : []);
  const [q, setQ] = useState('');
  const togglePick = (id: string) => {
    setErr('');
    setPromo(null);
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id));
    if (picked.length >= settings.bundleSize) return setErr(fill(p.bundleFull, { n: settings.bundleSize }));
    setPicked([...picked, id]);
  };
  const list = candidates.filter((x) => !q.trim() || normalize(`${x.title} ${x.kind}`).includes(normalize(q)));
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
        <p className="font-serif text-xl">
          {fill(p.pending, {
            amount: money(pending.amount),
            d: pending.workIds ? `${fill(p.bundleItems, { k: pending.workIds.length })}, ${fill(p.days, { n: pending.days })}` : pending.workId ? `«${titleOf(pending.workId)}», ${termOf(pending.days)}` : fill(p.days, { n: pending.days }),
          })}
        </p>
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
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap" role="radiogroup" aria-label={p.choosePlan}>
        {options.map((x) => (
          <button
            key={x.key}
            type="button"
            role="radio"
            aria-checked={plan?.key === x.key}
            onClick={() => (setChosen(x.key), setPromo(null))}
            className={`max-w-xs rounded-xl border px-5 py-3 text-left ${plan?.key === x.key ? 'border-cream bg-cream text-ink' : 'border-cream/20 hover:border-cream/50'}`}
          >
            <span className="block font-serif text-[1.3rem]">{money(x.price)}</span>
            <span className={`block text-[0.85rem] ${plan?.key === x.key ? 'text-ink' : 'text-cream/80'}`}>{x.label}</span>
            <span className={`text-[0.8rem] ${plan?.key === x.key ? 'text-ink/60' : 'text-cream/55'}`}>{x.sub}</span>
          </button>
        ))}
      </div>

      {plan?.key === 'bundle' && (
        <div className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-sm text-cream/50">{p.bundlePick}</h2>
            <span className="text-sm tabular-nums text-cream">{fill(p.bundleCount, { k: picked.length, n: settings.bundleSize })}</span>
          </div>
          <input className="field mt-3" value={q} onChange={(e) => setQ(e.target.value)} placeholder={p.search} aria-label={p.search} />
          <ul className="mt-3 max-h-[22rem] divide-y divide-cream/10 overflow-y-auto rounded-xl border border-cream/10">
            {list.map((x) => {
              const on = picked.includes(x.key);
              const owned = ownsItem(x.key);
              const before = lastPurchase(x.key);
              return (
                <li key={x.key}>
                  <label className={`flex items-center gap-3 px-4 py-2.5 ${owned ? 'cursor-default opacity-55' : on ? 'cursor-pointer bg-cream/[0.06]' : 'cursor-pointer hover:bg-cream/[0.03]'}`}>
                    <input type="checkbox" checked={on || owned} disabled={owned} onChange={() => togglePick(x.key)} className="h-4 w-4 accent-[#8F2929]" />
                    <span className="min-w-0 flex-1 truncate font-serif text-[1.02rem]">{x.title}</span>
                    {owned ? (
                      <span className="shrink-0 text-[0.75rem] text-cream/60">{p.alreadyOpen}</span>
                    ) : before ? (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[0.75rem] text-red-soft">
                        <LuShoppingBag size={12} aria-hidden="true" /> {p.boughtBefore}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[0.75rem] text-cream/45">{x.kind}</span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {plan && (
        <div className="mt-8">
          <h2 className="text-sm text-cream/50">
            {p.promo} <span className="text-cream/35">({p.promoHint})</span>
          </h2>
          {promo ? (
            <p className="mt-2 flex flex-wrap items-center gap-3 text-[0.95rem]">
              <LuCheck size={16} className="text-red-soft" />
              <span className="font-medium tracking-wide">{promo.code}</span>
              <span className="text-cream/70">{promo.kind === 'free' ? p.promoFreeApplied : fill(p.promoApplied, { p: promo.percent })}</span>
              <button type="button" className="text-sm text-cream/50 underline underline-offset-4 hover:text-cream" onClick={() => setPromo(null)}>
                {p.promoRemove}
              </button>
            </p>
          ) : (
            <div className="mt-2 flex max-w-sm gap-2">
              <input
                className="field h-11 uppercase placeholder:normal-case"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value);
                  setErr('');
                }}
                aria-label={p.promo}
                autoCapitalize="characters"
                spellCheck={false}
              />
              <button
                type="button"
                className="btn-ghost shrink-0"
                disabled={busy || !promoCode.trim()}
                onClick={() =>
                  plan.key === 'bundle' && !picked.length
                    ? setErr(p.bundleEmpty)
                    : act(async () => setPromo(await previewPromo(promoCode, plan.planId, plan.workId, plan.key === 'bundle' ? picked : undefined)))
                }
              >
                {p.promoApply}
              </button>
            </div>
          )}
        </div>
      )}

      {plan && finalPrice === 0 && (
        <div className="mt-8 border-t border-cream/10 pt-6">
          <button type="button" className="btn-red" disabled={busy} onClick={() => act(() => claimPayment(plan.planId, plan.workId, plan.key === 'bundle' ? picked : undefined, promo?.code))}>
            {p.getFree}
          </button>
          {err && <p role="alert" className="mt-3 text-sm text-red-soft">{err}</p>}
        </div>
      )}

      {plan && finalPrice > 0 && (
        <>
          <h2 className="mt-10 text-sm text-cream/50">{p.howToPay}</h2>
          <ol className="mt-4 space-y-6">
            <li className="border-t border-cream/10 pt-4">
              <p className="mb-2 text-[0.85rem] text-cream/60">
                1. {fill(p.step1, { amount: money(finalPrice) })}
                {promo && <span className="ml-1 text-cream/35 line-through">{money(plan.price)}</span>}
                {settings.bank ? ` (${settings.bank})` : ''}
              </p>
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
              <button type="button" className="btn-red" disabled={busy || !settings.number} onClick={() => plan.key === 'bundle' && !picked.length ? setErr(p.bundleEmpty) : act(() => claimPayment(plan.planId, plan.workId, plan.key === 'bundle' ? picked : undefined, promo?.code))}>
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
  const { t } = useI18n();
  const p = t.profile;
  const acc = useAccount();
  const { query } = useLocation();
  const want = workById(query.get('w') ?? '');
  const wantChapter = want?.type === 'podcast' ? want.chapters.find((c) => c.id === query.get('c')) : undefined;
  const wantKey = want ? (wantChapter ? `${want.id}/${wantChapter.id}` : want.type === 'podcast' ? undefined : want.id) : undefined;
  const titleOf = useItemTitle();
  useMeta(`${p.title} — SADO-KHONA`, p.text);
  const waiting = acc.payments.some((x) => x.status === 'pending');
  useEffect(() => {
    void refresh();
    if (!waiting) return;
    const id = window.setInterval(() => void refresh(), 20_000); // the admin may confirm any moment
    return () => window.clearInterval(id);
  }, [waiting]);
  const user = acc.user;
  const settings = pay();

  return (
    <div className="wrap pt-28 sm:pt-32">
      <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{p.title}</h1>

      {wantKey && settings.enabled && !ownsItem(wantKey) && (
        <p className="mt-6 flex max-w-2xl items-start gap-3 rounded-xl border border-red-soft/40 bg-red/15 px-5 py-4 text-[0.95rem]">
          <LuLock size={18} className="mt-0.5 shrink-0 text-red-soft" />
          <span>
            {p.lockedToast}: «{titleOf(wantKey)}». {settings.freeParts > 0 && <span className="text-cream/60">{p.freeParts}.</span>}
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
                <p className="text-sm tabular-nums text-cream/55">{user.phone ? fmtPhone(user.phone) : `Telegram${user.telegram?.username ? ` @${user.telegram.username}` : ''}`}</p>
              </div>
            </div>
            <p className={`mt-6 text-[0.95rem] ${hasAccess() ? 'text-cream' : 'text-cream/55'}`}>
              {hasAccess() ? fill(p.accessUntil, { d: fmtDate(user.accessUntil) }) : settings.enabled ? '' : p.allFree}
            </p>
            {acc.purchases.length > 0 && (
              <div className="mt-8">
                <h2 className="text-sm text-cream/50">{p.history}</h2>
                <ul className="mt-2 divide-y divide-cream/10">
                  {acc.purchases.map((x, i) => {
                    const w = itemOf(x.workId).work;
                    const until = openUntil(x.workId);
                    // the newest purchase of a title shows its current state; older ones are history
                    const isLatest = acc.purchases.findIndex((y) => y.workId === x.workId) === i;
                    return w ? (
                      <li key={`${x.workId}-${x.at}`} className="flex items-baseline gap-3 py-2.5">
                        <LuShoppingBag size={13} className="shrink-0 translate-y-0.5 text-red-soft" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <Link to={`/work/${w.id}`} className="font-serif text-lg hover:underline hover:underline-offset-4">{titleOf(x.workId)}</Link>
                          <span className="block text-[0.78rem] text-cream/50">
                            {fmtDate(x.at)}{x.bundle ? ` · ${p.inSet}` : ''} · {isLatest && until > Date.now() ? fill(p.bookOpenUntil, { d: fmtDate(until) }) : p.expired}
                          </span>
                        </span>
                      </li>
                    ) : null;
                  })}
                </ul>
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/library" className="btn-ghost">{p.toLibrary}</Link>
              <button type="button" className="btn-ghost" onClick={logout}>
                <LuLogOut size={16} /> {p.logout}
              </button>
            </div>
          </div>
          {settings.enabled && <PayPanel key={wantKey ?? ''} wantKey={wantKey} />}
        </div>
      )}
    </div>
  );
}
