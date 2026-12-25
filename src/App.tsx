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
import type { PublicPage } from './types/esports';
import { buildWhatsappHref } from './utils/esportsUtils';

const VALID_PAGES: PublicPage[] = ['home', 'scrims', 'rooms', 'tournaments', 'results', 'admin'];

function readPageFromHash(): PublicPage {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (VALID_PAGES.includes(hash as PublicPage)) {
    return hash as PublicPage;
  }
  return 'home';
}

function AppShell() {
  const [currentPage, setCurrentPage] = useState<PublicPage>(() => readPageFromHash());
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const { isAdmin } = useAuth();
  const { settings, dataError } = useEsportsData();

  useEffect(() => {
    const onHashChange = () => setCurrentPage(readPageFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const titles: Record<PublicPage, string> = {
      home: `${settings.brandName || '4B ESPORTS'} – Free Fire MAX Tournaments & Daily Scrims`,
      scrims: `Scrims – ${settings.brandName || '4B ESPORTS'}`,
      rooms: `Match Room Details – ${settings.brandName || '4B ESPORTS'}`,
      tournaments: `Tournaments – ${settings.brandName || '4B ESPORTS'}`,
      results: `Results & Leaderboard – ${settings.brandName || '4B ESPORTS'}`,
      admin: `Admin Console – ${settings.brandName || '4B ESPORTS'}`,
    };
    document.title = titles[currentPage];
  }, [currentPage, settings.brandName]);

  const navigate = (page: PublicPage) => {
    if (page !== 'tournaments') {
      setSelectedTournamentId(null);
    }
    setCurrentPage(page);
    window.location.hash = page === 'home' ? '' : `#${page}`;
  };

  const openTournamentDetail = (id: string) => {
    setSelectedTournamentId(id);
    setCurrentPage('tournaments');
    window.location.hash = '#tournaments';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappHref = buildWhatsappHref(
    settings.whatsappNumber,
    'Hello 4B ESPORTS, I need information about upcoming matches.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100">
      <Navbar
        currentPage={currentPage}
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
        {currentPage === 'home' && (
          <HomePage
            onNavigate={navigate}
            onSelectTournament={openTournamentDetail}
          />
        )}
        {currentPage === 'scrims' && <ScrimsPage />}
        {currentPage === 'rooms' && <RoomsPage />}
        {currentPage === 'tournaments' && (
          <TournamentsPage
            selectedId={selectedTournamentId}
            onSelect={setSelectedTournamentId}
          />
        )}
        {currentPage === 'results' && <ResultsPage />}
        {currentPage === 'admin' && <AdminPage />}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      {whatsappHref && currentPage !== 'admin' && (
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
