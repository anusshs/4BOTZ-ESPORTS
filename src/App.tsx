import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EsportsDataProvider, useEsportsData } from './context/EsportsDataContext';
import { HomePage } from './pages/HomePage';
import { ScrimsPage } from './pages/ScrimsPage';
import { RoomsPage } from './pages/RoomsPage';
import { TournamentsPage } from './pages/TournamentsPage';
import { ResultsPage } from './pages/ResultsPage';
import { AdminPage } from './pages/AdminPage';
import { DetailPage } from './pages/DetailPage';
import type { DetailKind, PublicPage } from './types/esports';
import {
  buildDetailHash,
  buildWhatsappHref,
  parseDetailHash,
} from './utils/esportsUtils';

const VALID_PAGES: PublicPage[] = ['home', 'scrims', 'rooms', 'tournaments', 'results', 'admin'];

const DETAIL_PARENT_PAGE: Record<DetailKind, PublicPage> = {
  match: 'home',
  'free-scrim': 'scrims',
  'paid-scrim': 'scrims',
  room: 'rooms',
  tournament: 'tournaments',
  announcement: 'home',
  result: 'results',
};

function readRouteFromHash(): {
  page: PublicPage;
  detail: { kind: DetailKind; id: string } | null;
} {
  const detail = parseDetailHash(window.location.hash);
  if (detail) {
    return { page: DETAIL_PARENT_PAGE[detail.kind], detail };
  }
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (VALID_PAGES.includes(hash as PublicPage)) {
    return { page: hash as PublicPage, detail: null };
  }
  return { page: 'home', detail: null };
}

function AppShell() {
  const [route, setRoute] = useState(() => readRouteFromHash());
  const { isAdmin } = useAuth();
  const { settings, dataError } = useEsportsData();

  useEffect(() => {
    const onHashChange = () => setRoute(readRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const brand = settings.brandName || '4B ESPORTS';
    if (route.detail) {
      const labels: Record<DetailKind, string> = {
        match: 'Match Details',
        'free-scrim': 'Free Scrim Details',
        'paid-scrim': 'Paid Scrim Details',
        room: 'Match Room Details',
        tournament: 'Tournament Details',
        announcement: 'Announcement',
        result: 'Match Result',
      };
      document.title = `${labels[route.detail.kind]} – ${brand}`;
      return;
    }
    const titles: Record<PublicPage, string> = {
      home: `${brand} – Free Fire MAX Tournaments & Daily Scrims`,
      scrims: `Scrims – ${brand}`,
      rooms: `Match Room Details – ${brand}`,
      tournaments: `Tournaments – ${brand}`,
      results: `Results & Leaderboard – ${brand}`,
      admin: `Admin Console – ${brand}`,
    };
    document.title = titles[route.page];
  }, [route, settings.brandName]);

  const navigate = (page: PublicPage) => {
    setRoute({ page, detail: null });
    window.location.hash = page === 'home' ? '' : `#${page}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openDetail = (kind: DetailKind, id: string) => {
    setRoute({ page: DETAIL_PARENT_PAGE[kind], detail: { kind, id } });
    window.location.hash = buildDetailHash(kind, id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const openTournamentDetail = (id: string) => {
    openDetail('tournament', id);
  };

  const whatsappHref = buildWhatsappHref(
    settings.whatsappNumber,
    'Hello 4B ESPORTS, I need information about upcoming matches.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100">
      <Navbar
        currentPage={route.page}
        onNavigate={navigate}
        settings={settings}
        isAdmin={isAdmin}
      />

      {dataError && (
        <div className="bg-red-950/70 border-b border-red-500/30 px-4 py-2.5 text-center text-xs text-red-200">
          {dataError}
        </div>
      )}

      <main className="flex-1">
        {route.detail ? (
          <DetailPage
            kind={route.detail.kind}
            id={route.detail.id}
            onNavigate={navigate}
            onOpenDetail={openDetail}
          />
        ) : (
          <>
            {route.page === 'home' && (
              <HomePage
                onNavigate={navigate}
                onSelectTournament={openTournamentDetail}
                onOpenDetail={openDetail}
              />
            )}
            {route.page === 'scrims' && <ScrimsPage onOpenDetail={openDetail} />}
            {route.page === 'rooms' && <RoomsPage onOpenDetail={openDetail} />}
            {route.page === 'tournaments' && (
              <TournamentsPage
                selectedId={null}
                onSelect={(id) => {
                  if (id) openDetail('tournament', id);
                  else navigate('tournaments');
                }}
              />
            )}
            {route.page === 'results' && <ResultsPage onOpenDetail={openDetail} />}
            {route.page === 'admin' && <AdminPage />}
          </>
        )}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      {whatsappHref && route.page !== 'admin' && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact 4B ESPORTS on WhatsApp"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-lg transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <EsportsDataProvider>
          <AppShell />
        </EsportsDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
