import type { ReactNode } from 'react';
import { AudioPlayer } from '../components/AudioPlayer';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { MobileNav } from '../components/MobileNav';
import { SearchOverlay } from '../components/Search';
import { SiteBanner } from '../components/SiteNotice';
import { usePlayer } from '../context/PlayerContext';
import { useLocation, useScrollTopOnNavigate } from '../lib/router';

/** Header, page, footer — plus the player, search and tab bar that persist across pages. */
export function MainLayout({ children }: { children: ReactNode }) {
  const { path } = useLocation();
  const player = usePlayer();
  useScrollTopOnNavigate();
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
