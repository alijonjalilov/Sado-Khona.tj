import type { ComponentType } from 'react';
import { LibraryProvider } from './context/LibraryContext';
import { PlayerProvider } from './context/PlayerContext';
import { ToastProvider } from './context/ToastContext';
import { UiProvider } from './context/UiContext';
import { MainLayout } from './layouts/MainLayout';
import { match, useLocation } from './lib/router';
import AboutPage from './pages/AboutPage';
import AudiobooksPage from './pages/AudiobooksPage';
import CatalogPage from './pages/CatalogPage';
import { CollectionDetailPage, CollectionsPage } from './pages/CollectionsPage';
import DiscoverPage from './pages/DiscoverPage';
import HomePage from './pages/HomePage';
import LecturesPage from './pages/LecturesPage';
import LibraryPage from './pages/LibraryPage';
import { NotFoundPage, ProfilePage } from './pages/MiscPages';
import PodcastsPage from './pages/PodcastsPage';
import SearchPage from './pages/SearchPage';
import WorkPage from './pages/WorkPage';
import AdminApp from './admin/AdminApp';
import { ClosedScreen } from './components/SiteNotice';
import { I18nProvider, useI18n } from './context/I18nContext';
import { siteClosed } from './data/site';

function Routes() {
  const { path } = useLocation();
  const simple: Record<string, ComponentType> = {
    '/': HomePage,
    '/catalog': CatalogPage,
    '/audiobooks': AudiobooksPage,
    '/podcasts': PodcastsPage,
    '/lectures': LecturesPage,
    '/collections': CollectionsPage,
    '/search': SearchPage,
    '/discover': DiscoverPage,
    '/library': LibraryPage,
    '/about': AboutPage,
    '/profile': ProfilePage,
  };
  const Page = simple[path];
  if (Page) return <Page />;
  let m = match('/work/:id', path);
  if (m) return <WorkPage id={m.id} />;
  m = match('/collections/:id', path);
  if (m) return <CollectionDetailPage id={m.id} />;
  return <NotFoundPage />;
}

/** The admin panel has its own layout; the rest of the site shares MainLayout. */
function Root() {
  const { path } = useLocation();
  useI18n(); // re-render when the content (and the site mode) changes
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminApp />;
  if (siteClosed()) return <ClosedScreen />;
  return (
    <MainLayout>
      <Routes />
    </MainLayout>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <LibraryProvider>
          <PlayerProvider>
            <UiProvider>
              <Root />
            </UiProvider>
          </PlayerProvider>
        </LibraryProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
