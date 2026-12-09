import { type ReactNode, useEffect } from 'react';
import { AudioPlayer } from '../components/AudioPlayer';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { MobileNav } from '../components/MobileNav';
import { SearchOverlay } from '../components/Search';
import { SiteBanner } from '../components/SiteNotice';
import { useI18n } from '../context/I18nContext';
import { usePlayer } from '../context/PlayerContext';
import { useToast } from '../context/ToastContext';
import { onLocked, refresh } from '../lib/account';
import { navigate, useLocation, useScrollTopOnNavigate } from '../lib/router';

/** Header, page, footer — plus the player, search and tab bar that persist across pages. */
export function MainLayout({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const toast = useToast();
  useEffect(() => {
    // access date and claim status may have changed since the last visit / while the tab was in the background
    void refresh();
    const onBack = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
  }, []);
  useEffect(() => {
    onLocked((work, index) => {
      toast(t.profile.lockedToast);
      const ch = work.type === 'podcast' ? work.chapters[index]?.id : undefined;
      navigate(`/profile?w=${encodeURIComponent(work.id)}${ch ? `&c=${encodeURIComponent(ch)}` : ''}`);
    });
  }, [t, toast]);
  const { path } = useLocation();
  const player = usePlayer();
  useScrollTopOnNavigate();
  // --bottom-h: how much of the screen the fixed bottom bars (phone tab bar, player) cover,
  // so full-screen home sections end right above them
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      let h = 0;
      document.querySelectorAll<HTMLElement>('[data-bottom-ui]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && getComputedStyle(el).display !== 'none') h = Math.max(h, Math.round(window.innerHeight - r.top));
      });
      root.style.setProperty('--bottom-h', `${Math.max(0, h)}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    document.querySelectorAll('[data-bottom-ui]').forEach((el) => ro.observe(el));
    window.addEventListener('resize', update);
    const id = window.setTimeout(update, 600); // after the player's slide-in animation
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.clearTimeout(id);
    };
  }, [player.work?.id]);
  return (
    <>
      <SiteBanner />
      <Header />
      <main id="main" key={path} className={`min-h-[70vh] animate-fade ${player.work ? 'pb-16 md:pb-24' : ''}`}>
        {children}
      </main>
      <Footer />
      <SearchOverlay />
      <AudioPlayer />
      <MobileNav />
    </>
  );
}
