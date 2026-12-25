import { useState } from 'react';
import {
  Calendar,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trash2,
  Trophy,
  Award,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEsportsData } from '../context/EsportsDataContext';
import { BRAND_ASSETS } from '../data/demoSeedData';
import { clearAllDemoData } from '../services/esportsService';
import { getTodayIST } from '../utils/esportsUtils';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SafeImage } from '../components/SafeImage';
import { AdminMatchesAndSchedule } from '../components/admin/AdminMatchesAndSchedule';
import { AdminRoomsManager, AdminScrimsManager } from '../components/admin/AdminRoomsAndScrims';
import {
  AdminAnnouncementsManager,
  AdminResultsManager,
  AdminSettingsManager,
  AdminTournamentsManager,
} from '../components/admin/AdminTournamentsAndContent';
import { AdminMediaManager } from '../components/admin/AdminMediaManager';
import { AdminPlayerLeaderboard } from '../components/admin/AdminPlayerLeaderboard';

type AdminTab =
  | 'overview'
  | 'matches'
  | 'schedule'
  | 'rooms'
  | 'media'
  | 'scrims'
  | 'tournaments'
  | 'results'
  | 'players'
  | 'announcements'
  | 'settings';

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'matches', label: 'Matches', icon: Swords },
  { id: 'schedule', label: 'Schedule', icon: Calendar },
  { id: 'rooms', label: 'Rooms', icon: KeyRound },
  { id: 'scrims', label: 'Scrims', icon: Swords },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy },
  { id: 'results', label: 'Results', icon: Award },
  { id: 'players', label: 'Players', icon: Users },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'media', label: 'Images', icon: ImageIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminPage() {
  const { authReady, user, isAdmin, authLoading, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const { settings, matches, freeScrims, paidScrims, tournaments, roomDetails, announcements, results, playerLeaderboard, demoItemCount } =
    useEsportsData();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [clearingDemo, setClearingDemo] = useState(false);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);

  const notify = (msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => setToast((cur) => (cur?.msg === msg ? null : cur)), 4000);
  };

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-4 py-24 text-center text-sm text-zinc-400">
        Verifying session…
      </div>
    );
  }

  // Unauthenticated gate (NO public registration!)
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-[#111114] border border-white/10 rounded-xl p-8 text-center space-y-5">
          <SafeImage
            src={settings.logoUrl || BRAND_ASSETS.logoMark}
            alt="4B ESPORTS logo"
            className="w-24 h-24 rounded-xl object-cover border border-white/15 mx-auto shadow-lg shadow-black/60"
          />
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-white">
              Admin Access Only
            </h1>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              Only the authorized administrator Google account can sign in to manage 4B ESPORTS matches, scrims, rooms, tournaments, and images.
            </p>
          </div>
          {authError && (
            <div className="p-3 rounded-md bg-red-950/50 border border-red-500/30 text-xs text-red-300">
              {authError}
            </div>
          )}
          <button
            type="button"
            disabled={authLoading}
            onClick={signInWithGoogle}
            className="w-full py-3 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            {authLoading ? 'Opening Google Sign-In…' : 'Sign In with Google'}
          </button>
          <p className="text-[11px] text-zinc-500">
            Public registration is disabled. Visitors have read-only access to published content.
          </p>
        </div>
      </div>
    );
  }

  // Signed in with non-admin account
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-[#111114] border border-red-500/30 rounded-xl p-8 text-center space-y-5">
          <ShieldAlert className="w-12 h-12 text-red-500 mx-auto" />
          <div>
            <h1 className="font-display text-3xl font-bold uppercase text-white">
              Access Denied
            </h1>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              Signed in as <span className="font-mono text-zinc-200">{user.email}</span>. Only the authorized administrator can access the 4B ESPORTS management console.
            </p>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const today = getTodayIST();
  const kpis = [
    { label: 'Total Matches', value: matches.length },
    { label: "Today's Matches", value: matches.filter((m) => m.date === today).length },
    { label: 'Upcoming Matches', value: matches.filter((m) => m.status === 'Upcoming').length },
    { label: 'Completed Matches', value: matches.filter((m) => m.status === 'Completed').length },
    { label: 'Active Tournaments', value: tournaments.filter((t) => t.status !== 'Completed').length },
    { label: 'Free Scrims', value: freeScrims.length },
    { label: 'Paid Scrims', value: paidScrims.length },
    { label: 'Stored Rooms', value: roomDetails.length },
  ];

  const handleClearDemo = async () => {
    setClearingDemo(true);
    try {
      const removed = await clearAllDemoData();
      notify(
        removed > 0
          ? `Permanently removed ${removed} demo item${removed === 1 ? '' : 's'} from Firestore. Only your uploaded content will appear.`
          : 'No demo items found in Firestore.'
      );
      setConfirmClearDemo(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to clear demo data.', true);
    } finally {
      setClearingDemo(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-60 shrink-0 space-y-4">
          <div className="bg-[#111114] border border-white/10 rounded-lg p-4">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold mb-1">
              <ShieldCheck className="w-4 h-4" />
              Verified Admin
            </div>
            <p className="text-xs font-mono text-zinc-300 truncate">{user.email}</p>
            <button
              type="button"
              onClick={signOutUser}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 rounded text-xs text-zinc-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          <nav className="bg-[#111114] border border-white/10 rounded-lg p-2 flex lg:flex-col gap-1 overflow-x-auto">
            {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
            <div>
              <h1 className="font-display text-4xl font-bold uppercase text-white">
                {SIDEBAR_ITEMS.find((i) => i.id === tab)?.label} Management
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                All edits persist directly to Firestore and update the public website immediately.
              </p>
            </div>
            {toast && (
              <div
                className={`px-4 py-2 rounded-md text-xs font-medium border ${
                  toast.isError
                    ? 'bg-red-950/60 border-red-500/40 text-red-200'
                    : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {toast.msg}
              </div>
            )}
          </div>

          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {kpis.map((k) => (
                  <div
                    key={k.label}
                    className="bg-[#111114] border border-white/10 rounded-lg p-5"
                  >
                    <p className="text-xs text-zinc-400">{k.label}</p>
                    <p className="font-mono text-3xl font-semibold text-white mt-2 tabular-nums">
                      {k.value}
                    </p>
                  </div>
                ))}
              </div>

              {demoItemCount > 0 && (
                <div className="bg-[#111114] border border-red-500/30 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold uppercase text-white flex items-center gap-2">
                      <Trash2 className="w-5 h-5 text-red-400" />
                      Clear Remaining Demo Data
                    </h2>
                    <p className="text-sm text-zinc-400 mt-1 max-w-xl">
                      Demo items are already hidden from the website. Found{' '}
                      <span className="font-mono text-white">{demoItemCount}</span> old demo record
                      {demoItemCount === 1 ? '' : 's'} still stored in Firestore. Delete them permanently without touching your uploaded items.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={clearingDemo}
                    onClick={() => setConfirmClearDemo(true)}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    {clearingDemo ? 'Clearing…' : 'Clear All Demo Data'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="bg-[#111114] border border-white/10 rounded-lg p-5 space-y-2">
                  <h3 className="font-semibold text-white">Content Summary</h3>
                  <p className="text-zinc-400">Announcements: <span className="font-mono text-white">{announcements.length}</span></p>
                  <p className="text-zinc-400">Published Results: <span className="font-mono text-white">{results.length}</span></p>
                  <p className="text-zinc-400">Leaderboard Players: <span className="font-mono text-white">{playerLeaderboard.length}</span></p>
                </div>
                <div className="bg-[#111114] border border-white/10 rounded-lg p-5 space-y-2">
                  <h3 className="font-semibold text-white">Security Boundary</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Firestore and Storage rules enforce single-admin writes with verified email authorization. Unpublished rooms remain hidden from public queries.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'matches' && <AdminMatchesAndSchedule mode="matches" onNotify={notify} />}
          {tab === 'schedule' && <AdminMatchesAndSchedule mode="schedule" onNotify={notify} />}
          {tab === 'rooms' && <AdminRoomsManager onNotify={notify} />}
          {tab === 'scrims' && <AdminScrimsManager onNotify={notify} />}
          {tab === 'tournaments' && <AdminTournamentsManager onNotify={notify} />}
          {tab === 'results' && <AdminResultsManager onNotify={notify} />}
          {tab === 'players' && <AdminPlayerLeaderboard onNotify={notify} />}
          {tab === 'announcements' && <AdminAnnouncementsManager onNotify={notify} />}
          {tab === 'media' && <AdminMediaManager onNotify={notify} />}
          {tab === 'settings' && <AdminSettingsManager onNotify={notify} />}
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearDemo}
        title="Permanently Clear Demo Data"
        description={`This will delete ${demoItemCount} demo record${demoItemCount === 1 ? '' : 's'} from Firestore. All real items you uploaded (such as custom scrims, matches, rooms, images, and players) will be kept untouched.`}
        confirmLabel="Clear Demo Data"
        busy={clearingDemo}
        onConfirm={handleClearDemo}
        onCancel={() => setConfirmClearDemo(false)}
      />
    </div>
  );
}
