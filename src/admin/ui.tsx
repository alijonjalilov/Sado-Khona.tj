import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import type { L10n, Lang } from '../data/types';

export const LANGS: { code: Lang; label: string }[] = [
  { code: 'tg', label: 'TJ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];
export const emptyL10n = (): L10n => ({ tg: '', ru: '', en: '' });

export const input =
  'h-10 w-full rounded-lg border border-cream/15 bg-ink px-3 text-[0.92rem] text-cream outline-none transition-colors placeholder:text-cream/30 focus:border-cream/50';
export const btn = 'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:opacity-40';
export const btnPrimary = `${btn} bg-cream text-ink hover:bg-paper`;
export const btnGhost = `${btn} border border-cream/15 text-cream hover:border-cream/50`;
export const btnDanger = `${btn} border border-red-soft/40 text-red-soft hover:bg-red hover:text-paper hover:border-red`;

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[0.8rem] text-cream/60">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[0.75rem] text-cream/40">{hint}</span>}
    </label>
  );
}

/** Three-language field: TJ is required, RU/EN optional. */
export function L10nField({ label, value, onChange, multiline, required }: { label: string; value: L10n; onChange: (v: L10n) => void; multiline?: boolean; required?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.8rem] text-cream/60">
        {label} {required && <span className="text-red-soft">*</span>}
      </legend>
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">
        {LANGS.map((l) => (
          <div key={l.code} className="relative">
            <span className="pointer-events-none absolute left-3 top-2.5 text-[0.7rem] font-semibold text-cream/35">{l.label}</span>
            {multiline ? (
              <textarea
                value={value[l.code]}
                onChange={(e) => onChange({ ...value, [l.code]: e.target.value })}
                rows={4}
                lang={l.code}
                aria-label={`${label} ${l.label}`}
                className={`${input} h-auto py-2 pl-10 leading-relaxed`}
              />
            ) : (
              <input
                value={value[l.code]}
                onChange={(e) => onChange({ ...value, [l.code]: e.target.value })}
                lang={l.code}
                aria-label={`${label} ${l.label}`}
                className={`${input} pl-10`}
              />
            )}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ checked, onChange, label, hideLabel }: { checked: boolean; onChange: (v: boolean) => void; label: string; hideLabel?: boolean }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm">
      <button type="button" role="switch" aria-checked={checked} aria-label={label || undefined} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-red-soft' : 'bg-cream/20'}`}>
        <span className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-paper transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </button>
      {!hideLabel && label}
    </label>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-cream/10 pb-6">
      <div>
        <h1 className="font-serif text-[2rem] leading-tight sm:text-[2.4rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-cream/55">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ── Confirm dialog (no window.confirm) ── */
type ConfirmFn = (text: string, action: string) => Promise<boolean>;
const ConfirmCtx = createContext<ConfirmFn>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<{ text: string; action: string; resolve: (v: boolean) => void } | null>(null);
  useEffect(() => {
    if (!req) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        req.resolve(false);
        setReq(null);
      }
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [req]);
  const close = (v: boolean) => {
    req?.resolve(v);
    setReq(null);
  };
  return (
    <ConfirmCtx.Provider value={(text, action) => new Promise((resolve) => setReq({ text, action, resolve }))}>
      {children}
      {req && (
        <div className="fixed inset-0 z-[90] flex animate-fade items-center justify-center bg-ink/80 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true">
          <div className="w-full max-w-md animate-rise rounded-2xl border border-cream/10 bg-graphite p-6">
            <div className="flex gap-3">
              <LuTriangleAlert size={22} className="mt-0.5 shrink-0 text-red-soft" />
              <p className="text-[0.98rem] leading-relaxed">{req.text}</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className={btnGhost} onClick={() => close(false)} autoFocus>
                Отмена
              </button>
              <button type="button" className={`${btn} bg-red text-paper hover:bg-red-soft`} onClick={() => close(true)}>
                {req.action}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);
