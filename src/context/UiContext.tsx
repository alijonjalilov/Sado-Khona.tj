import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

interface Ui {
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}
const Ctx = createContext<Ui>({ searchOpen: false, openSearch: () => {}, closeSearch: () => {} });

export function UiProvider({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const v = useMemo(() => ({ searchOpen, openSearch: () => setSearchOpen(true), closeSearch: () => setSearchOpen(false) }), [searchOpen]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useUi = () => useContext(Ctx);
