/* Панель управления SADO-KHONA (#/admin). Интерфейс только на русском. */
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import {
  LuBookOpen, LuExternalLink, LuEye, LuEyeOff, LuHouse, LuKeyRound, LuLanguages, LuLayers, LuLayoutDashboard, LuLoader, LuLock, LuLogOut, LuWallet, LuServer, LuUsers,
} from 'react-icons/lu';
import { IS_DEMO } from '../config';
import { useToast } from '../context/ToastContext';
import { type ContentState, saveContent } from '../data/store';
import { Link, match, navigate, useLocation } from '../lib/router';
import { clearSession, DEMO_LOGIN, DEMO_PASSWORD, login, readSession, type Session } from './api';
import { AuthorEditor, AuthorsList } from './AuthorsAdmin';
import { CollectionEditor, CollectionsList } from './CollectionsAdmin';
import { HomeAdmin } from './HomeAdmin';
import { Overview } from './Overview';
import { PaymentsAdmin } from './PaymentsAdmin';
import { SiteAdmin } from './SiteAdmin';
import { TextsAdmin } from './TextsAdmin';
import { btnPrimary, ConfirmProvider, input } from './ui';
import { WorkEditor } from './WorkEditor';
import { WorksList } from './WorksList';

interface AdminCtx {
  session: Session;
  /** Apply a change to the site content and save it. Returns true on success. */
  save: (fn: (d: ContentState) => void, message?: string) => Promise<boolean>;
}
const Ctx = createContext<AdminCtx | null>(null);
export const useAdmin = () => useContext(Ctx)!;

function Mark() {
  return (
    <svg viewBox="0 0 24 30" className="h-8 w-[26px] text-red-soft" aria-hidden="true">
      <path d="M2 29 V14 C2 8 7 5 12 1 C17 5 22 8 22 14 V29" fill="none" stroke="currentColor" strokeWidth="1.8" />
      {[7, 10, 13, 16].map((x, i) => (
        <line key={x} x1={x + 0.5} x2={x + 0.5} y1={22 - [3, 6, 4, 2][i]} y2={22 + [3, 6, 4, 2][i]} stroke="#F0EDE6" strokeWidth="1.6" strokeLinecap="round" />
      ))}
    </svg>
  );
}

function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    document.title = 'Вход в панель управления — SADO-KHONA';
  }, []);
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-ink px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center">
          <Mark />
          <h1 className="mt-5 font-serif text-[2rem] leading-tight">Панель управления</h1>
          <p className="mt-2 text-sm text-cream/55">SADO-KHONA · вход для администратора</p>
        </div>
        <form
          className="mt-10 space-y-4 rounded-2xl border border-cream/10 bg-graphite p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              onDone(await login(name, pass));
            } catch (err) {
              const m = (err as Error).message;
              setError(
                m === 'bad-credentials' ? 'Неверный логин или пароль.'
                : m === 'too-many-attempts' ? 'Слишком много неудачных попыток. Подождите 15 минут.'
                : m === 'not-configured' ? 'На сервере не заданы логин и пароль (переменные ADMIN_LOGIN и ADMIN_PASSWORD в Railway).'
                : 'Сервер не отвечает. Проверьте подключение и попробуйте ещё раз.',
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block">
            <span className="mb-1.5 block text-[0.8rem] text-cream/60">Логин</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" autoFocus className={`${input} h-11`} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[0.8rem] text-cream/60">Пароль</span>
            <span className="relative block">
              <input value={pass} onChange={(e) => setPass(e.target.value)} type={show ? 'text' : 'password'} autoComplete="current-password" className={`${input} h-11 pr-11`} />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Скрыть пароль' : 'Показать пароль'} className="absolute right-1 top-1 inline-flex h-9 w-9 items-center justify-center rounded-md text-cream/50 hover:text-cream">
                {show ? <LuEyeOff size={17} /> : <LuEye size={17} />}
              </button>
            </span>
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-soft">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !name || !pass} className={`${btnPrimary} h-11 w-full`}>
            {busy ? <LuLoader size={17} className="animate-spin" /> : <LuKeyRound size={17} />} Войти
          </button>
        </form>
        {IS_DEMO && (
          <div className="mt-4 rounded-xl border border-red-soft/30 px-4 py-3 text-[0.82rem] leading-relaxed text-cream/65">
            <p className="font-medium text-cream">Демо-режим</p>
            <p className="mt-1">
              Логин <code className="text-cream">{DEMO_LOGIN}</code>, пароль <code className="text-cream">{DEMO_PASSWORD}</code>. Пароль проверяется в браузере — это только для просмотра. После подключения сервера на Railway пароль будет проверять сервер.
            </p>
          </div>
        )}
        <p className="mt-6 text-center">
          <Link to="/" className="text-sm text-cream/50 hover:text-cream">
            Вернуться на сайт
          </Link>
        </p>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/admin', label: 'Обзор', icon: LuLayoutDashboard, exact: true },
  { to: '/admin/works', label: 'Материалы', icon: LuBookOpen },
  { to: '/admin/authors', label: 'Авторы', icon: LuUsers },
  { to: '/admin/collections', label: 'Коллекции', icon: LuLayers },
  { to: '/admin/home', label: 'Главная страница', icon: LuHouse },
  { to: '/admin/site', label: 'Доступ к сайту', icon: LuLock },
  { to: '/admin/payments', label: 'Оплата и слушатели', icon: LuWallet },
  { to: '/admin/texts', label: 'Тексты и переводы', icon: LuLanguages },
];

function Shell({ session, onLogout, children }: { session: Session; onLogout: () => void; children: ReactNode }) {
  const { path } = useLocation();
  const active = (n: (typeof NAV)[number]) => (n.exact ? path === n.to : path === n.to || path.startsWith(n.to + '/'));
  return (
    <div className="min-h-[100dvh] bg-ink lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="border-b border-cream/10 bg-graphite lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:py-6">
          <Link to="/admin" className="flex items-center gap-2.5">
            <Mark />
            <span>
              <span className="block font-serif text-[1.05rem] leading-none">SADO-KHONA</span>
              <span className="text-[0.72rem] text-cream/45">Панель управления</span>
            </span>
          </Link>
          <button type="button" onClick={onLogout} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-cream/60 hover:text-cream lg:hidden">
            <LuLogOut size={16} /> Выйти
          </button>
        </div>
        <nav aria-label="Разделы панели" className="scroll-row gap-1 px-3 pb-3 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              aria-current={active(n) ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-[0.92rem] transition-colors ${active(n) ? 'bg-cream/10 text-cream' : 'text-cream/60 hover:bg-cream/5 hover:text-cream'}`}
            >
              <n.icon size={17} className={active(n) ? 'text-red-soft' : ''} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden space-y-1 border-t border-cream/10 p-3 lg:block">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.9rem] text-cream/60 hover:bg-cream/5 hover:text-cream">
            <LuExternalLink size={16} /> Открыть сайт
          </Link>
          <div className="flex items-center justify-between rounded-lg px-3 py-2.5">
            <span className="text-[0.85rem] text-cream/45">{session.login}</span>
            <button type="button" onClick={onLogout} className="inline-flex items-center gap-1.5 text-[0.85rem] text-cream/60 hover:text-cream">
              <LuLogOut size={15} /> Выйти
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        {IS_DEMO && (
          <div className="flex items-center gap-2 border-b border-red-soft/25 bg-red/15 px-5 py-2.5 text-[0.8rem] text-cream/80 sm:px-8">
            <LuServer size={15} className="shrink-0 text-red-soft" />
            Демо-режим: изменения видны только в этом браузере. После подключения сервера Railway они будут сохраняться для всех посетителей.
          </div>
        )}
        <main className="mx-auto max-w-[1180px] px-5 pb-32 pt-8 sm:px-8 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}

function AdminRoutes() {
  const { path } = useLocation();
  let m;
  if (path === '/admin') return <Overview />;
  if (path === '/admin/works') return <WorksList />;
  if (path === '/admin/works/new') return <WorkEditor id={null} />;
  if ((m = match('/admin/works/:id', path))) return <WorkEditor id={m.id} />;
  if (path === '/admin/authors') return <AuthorsList />;
  if (path === '/admin/authors/new') return <AuthorEditor id={null} />;
  if ((m = match('/admin/authors/:id', path))) return <AuthorEditor id={m.id} />;
  if (path === '/admin/collections') return <CollectionsList />;
  if (path === '/admin/collections/new') return <CollectionEditor id={null} />;
  if ((m = match('/admin/collections/:id', path))) return <CollectionEditor id={m.id} />;
  if (path === '/admin/home') return <HomeAdmin />;
  if (path === '/admin/texts') return <TextsAdmin />;
  if (path === '/admin/site') return <SiteAdmin />;
  if (path === '/admin/payments') return <PaymentsAdmin />;
  return <Overview />;
}

export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(readSession);
  const toast = useToast();
  const { path } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [path]);
  useEffect(() => {
    if (session) document.title = 'Панель управления — SADO-KHONA';
  }, [session, path]);

  if (!session) return <Login onDone={setSession} />;

  const ctx: AdminCtx = {
    session,
    save: async (fn, message = 'Сохранено') => {
      try {
        await saveContent(fn, session.token);
        toast(message);
        return true;
      } catch {
        toast('Не удалось сохранить. Проверьте подключение к серверу.');
        return false;
      }
    },
  };
  return (
    <Ctx.Provider value={ctx}>
      <ConfirmProvider>
        <Shell
          session={session}
          onLogout={() => {
            clearSession();
            setSession(null);
            navigate('/');
          }}
        >
          <AdminRoutes />
        </Shell>
      </ConfirmProvider>
    </Ctx.Provider>
  );
}
