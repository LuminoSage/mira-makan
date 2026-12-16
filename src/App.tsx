import { LoaderCircle, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useEffect, useId } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { EmptyState } from './components/EmptyState';
import { CabeNgantuk } from './components/Illustrations';
import { LanguageSuggestion } from './components/Language';
import { SideNav, TabBar } from './components/Nav';
import { StorageNotice } from './components/Notices';
import { Sheet } from './components/Sheet';
import { Toaster } from './components/Toaster';
import { useVenueSheet } from './hooks/useAppNavigation';
import { useSplitView } from './hooks/useMediaQuery';
import { usePageMeta } from './hooks/usePageMeta';
import { useLocale, useT } from './i18n';
import { pageMetaFor } from './lib/seo';
import type { StorageAdapter } from './lib/storage';
import Beranda from './pages/Beranda';
import Jelajahi from './pages/Jelajahi';
import Tersimpan from './pages/Tersimpan';
import { AppDataProvider } from './state/AppData';
import { FiltersProvider } from './state/Filters';
import { UiProvider, useUi } from './state/Ui';
import { useVenues, VenuesProvider } from './state/Venues';

// The three light tabs ship in the first bundle; Leaflet screens and the
// venue detail load on demand.
const VenueDetail = lazy(() => import('./components/VenueDetail').then((m) => ({ default: m.VenueDetail })));
const Peta = lazy(() => import('./pages/Peta'));
const ExploreSplit = lazy(() => import('./pages/ExploreSplit'));
const TempatForm = lazy(() => import('./pages/TempatForm'));

function ScreenLoading() {
  const t = useT();
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-ink-2" role="status">
      <LoaderCircle size={28} className="animate-spin" aria-hidden="true" />
      <p className="text-[15px]">{t.common.wait}</p>
    </div>
  );
}

function VenueSheetHost() {
  const t = useT();
  const { openId, close } = useVenueSheet();
  const { byId, status } = useVenues();
  const titleId = useId();
  if (!openId || status !== 'ready') return null;
  const venue = byId.get(openId);
  return (
    <Sheet onClose={close} labelledBy={titleId}>
      {venue ? (
        <Suspense fallback={<ScreenLoading />}>
          <VenueDetail venue={venue} titleId={titleId} />
        </Suspense>
      ) : (
        <div>
          <h2 id={titleId} className="sr-only">
            {t.common.notFoundHeading}
          </h2>
          <EmptyState art={<CabeNgantuk className="w-full" />} title={t.common.notFoundTitle} body={t.common.notFoundBody} />
        </div>
      )}
    </Sheet>
  );
}

function Shell() {
  const t = useT();
  const locale = useLocale();
  const split = useSplitView();
  const { pathname } = useLocation();
  const { status, retry } = useVenues();
  const { markSavedSeen } = useUi();
  const exploring = pathname === '/jelajahi' || pathname === '/peta';
  usePageMeta(pageMetaFor(pathname, t.seo), locale);

  useEffect(() => {
    if (pathname.startsWith('/tersimpan')) markSavedSeen();
  }, [pathname, markSavedSeen]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  let content;
  if (status === 'error') {
    content = (
      <EmptyState
        art={<CabeNgantuk className="w-full" />}
        title={t.common.loadFailedTitle}
        body={t.common.loadFailedBody}
        action={
          <button type="button" onClick={retry} className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-on-primary">
            <RotateCcw size={16} aria-hidden="true" />
            {t.common.retry}
          </button>
        }
      />
    );
  } else if (split && exploring) {
    // Every screen paints right away; the parts that need the venue data show
    // their own "Lagi nyiapin datanya…" until it arrives.
    // Rendered outside <Routes> so /jelajahi ↔ /peta keeps the same list and map.
    content = <ExploreSplit />;
  } else {
    content = (
      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route path="/jelajahi" element={<Jelajahi />} />
        <Route path="/peta" element={<Peta />} />
        <Route path="/tersimpan" element={<Tersimpan />} />
        <Route path="/tersimpan/tambah" element={<TempatForm />} />
        <Route path="/tersimpan/ubah/:id" element={<TempatForm />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  const fullBleed = split && exploring;
  return (
    <>
      <div className="status-bar-backdrop" aria-hidden="true" />
      <a
        href="#konten"
        className="sr-only z-[80] rounded-full bg-primary px-4 py-2 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.common.skipToContent}
      </a>
      <StorageNotice />
      <Toaster />
      {split ? <SideNav /> : <TabBar />}
      <main
        id="konten"
        className={
          fullBleed
            ? ''
            : split
              ? 'min-h-dvh pl-[88px]'
              : 'min-h-dvh pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6.5rem)] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]'
        }
      >
        <div className={fullBleed ? '' : split ? 'mx-auto max-w-2xl px-6 pt-8 pb-16' : 'mx-auto max-w-2xl'}>
          {!fullBleed && <LanguageSuggestion />}
          <Suspense fallback={<ScreenLoading />}>{content}</Suspense>
        </div>
      </main>
      <VenueSheetHost />
    </>
  );
}

export default function App({ storage }: { storage: StorageAdapter }) {
  return (
    <AppDataProvider storage={storage}>
      <UiProvider>
        <FiltersProvider>
          <VenuesProvider>
            <Shell />
          </VenuesProvider>
        </FiltersProvider>
      </UiProvider>
    </AppDataProvider>
  );
}
