import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Pin, Search, Trophy, User, Users } from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import type { DetailKind, PublicPage } from '../types/esports';
import {
  formatFourBotzPosition,
  formatISTDate,
  formatISTTime,
  getCurrentISTTimeLabel,
  getTodayIST,
  sortPlayerLeaderboard,
} from '../utils/esportsUtils';
import { BRAND_ASSETS } from '../data/demoSeedData';
import { SafeImage } from '../components/SafeImage';
import { DemoMarker, EmptyState, MatchStatusText, SectionHeading } from '../components/UiHelpers';

interface HomePageProps {
  onNavigate: (page: PublicPage) => void;
  onSelectTournament?: (id: string) => void;
  onOpenDetail: (kind: DetailKind, id: string) => void;
}

export function HomePage({ onNavigate, onSelectTournament, onOpenDetail }: HomePageProps) {
  const {
    matches,
    freeScrims,
    paidScrims,
    tournaments,
    announcements,
    results,
    playerLeaderboard,
    settings,
    loading,
    nowMs,
  } = useEsportsData();

  const [search, setSearch] = useState('');
  const todayIst = getTodayIST(new Date(nowMs));
  const istClock = getCurrentISTTimeLabel(new Date(nowMs));

  const publishedMatches = useMemo(
    () => matches.filter((m) => m.published),
    [matches]
  );

  const liveMatches = useMemo(
    () => publishedMatches.filter((m) => m.status === 'Live'),
    [publishedMatches]
  );

  const todaysMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedMatches.filter(
      (m) =>
        m.date === todayIst &&
        (!q ||
          m.title.toLowerCase().includes(q) ||
          m.map.toLowerCase().includes(q) ||
          m.matchType.toLowerCase().includes(q))
    );
  }, [publishedMatches, todayIst, search]);

  const upcomingMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedMatches
      .filter(
        (m) =>
          (m.date > todayIst || (m.date === todayIst && m.status === 'Upcoming')) &&
          (!q ||
            m.title.toLowerCase().includes(q) ||
            m.map.toLowerCase().includes(q) ||
            m.matchType.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [publishedMatches, todayIst, search]);

  const activeTournaments = useMemo(
    () => tournaments.filter((t) => t.published && t.status !== 'Completed'),
    [tournaments]
  );

  const publishedAnnouncements = useMemo(
    () => announcements.filter((a) => a.published).slice(0, 4),
    [announcements]
  );

  const latestResults = useMemo(
    () => results.filter((r) => r.published).slice(0, 3),
    [results]
  );

  const topPlayers = useMemo(
    () => sortPlayerLeaderboard(playerLeaderboard.filter((p) => p.published)).slice(0, 10),
    [playerLeaderboard]
  );

  const publishedResultsCount = useMemo(
    () => results.filter((r) => r.published).length,
    [results]
  );

  const activeScrimCount =
    freeScrims.filter((s) => s.published && s.status !== 'Closed').length +
    paidScrims.filter((s) => s.published && s.registrationStatus !== 'Closed').length;

  return (
    <div className="space-y-20">
      {/* A. Hero Section */}
      <section className="relative overflow-hidden border-b border-white/8">
        <div className="absolute inset-0">
          <SafeImage
            src={settings.bannerUrl || BRAND_ASSETS.heroBanner}
            alt="4B ESPORTS tournament stage"
            className="w-full h-full object-cover object-center opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/68 to-[#09090b]/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090b]/92 via-[#09090b]/48 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-14 lg:pt-24 lg:pb-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-zinc-300 mb-5">
              <span className="text-orange-400 font-semibold uppercase tracking-wider">
                Free Fire MAX Esports
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{liveMatches.length > 0 ? `${liveMatches.length} Live Match${liveMatches.length > 1 ? 'es' : ''}` : settings.liveStatusText || 'Tournament Portal'}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{istClock}</span>
            </div>

            <h1 className="font-display text-5xl sm:text-7xl lg:text-[84px] font-bold uppercase tracking-tight text-white leading-[0.94] text-balance">
              {settings.brandName || '4B ESPORTS'}
            </h1>
            <p className="font-display text-2xl sm:text-3xl font-semibold uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-orange-400 mt-3">
              {settings.tagline || 'COMPETE. DOMINATE. CONQUER.'}
            </p>
            <p className="text-base text-zinc-300 max-w-xl mt-5 leading-relaxed">
              Organized daily free scrims, competitive paid lobbies, championship brackets, live IST schedules, and verified match room access — built for serious Free Fire MAX squads.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => onNavigate('scrims')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
              >
                View Scrims
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tournaments')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/8 hover:bg-white/14 border border-white/15 text-white text-sm font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
              >
                View Tournaments
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rooms')}
                className="inline-flex items-center gap-2 px-4 py-3 text-zinc-300 hover:text-orange-400 text-sm font-medium transition-colors cursor-pointer"
              >
                Match Room Details
              </button>
            </div>
          </div>

          {/* Live highlight strip */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-t border-b border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10 bg-[#0d0d11]/75 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="group p-5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-zinc-400 group-hover:text-zinc-200 uppercase tracking-wider transition-colors">Today&apos;s Matches</p>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 transition-colors shrink-0" />
              </div>
              <p className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {todaysMatches.length}
              </p>
              <p className="text-xs text-zinc-500 mt-1">{formatISTDate(todayIst)}</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="group p-5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-zinc-400 group-hover:text-zinc-200 uppercase tracking-wider transition-colors">Live Now</p>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 transition-colors shrink-0" />
              </div>
              <p className="font-mono text-2xl font-semibold text-red-400 mt-1 tabular-nums">
                {liveMatches.length}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                {liveMatches[0] ? liveMatches[0].map : 'Standby for next lobby'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scrims')}
              className="group p-5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-zinc-400 group-hover:text-zinc-200 uppercase tracking-wider transition-colors">Open Scrims</p>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 transition-colors shrink-0" />
              </div>
              <p className="font-mono text-2xl font-semibold text-orange-400 mt-1 tabular-nums">
                {activeScrimCount}
              </p>
              <p className="text-xs text-zinc-500 mt-1">Free &amp; Paid lobbies</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tournaments')}
              className="group p-5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-zinc-400 group-hover:text-zinc-200 uppercase tracking-wider transition-colors">Active Tournaments</p>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 transition-colors shrink-0" />
              </div>
              <p className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {activeTournaments.length}
              </p>
              <p className="text-xs text-zinc-500 mt-1">Upcoming &amp; Ongoing</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="group p-5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 col-span-2 sm:col-span-1"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-zinc-400 group-hover:text-zinc-200 uppercase tracking-wider transition-colors">Results</p>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-orange-400 transition-colors shrink-0" />
              </div>
              <p className="font-mono text-2xl font-semibold text-emerald-400 mt-1 tabular-nums">
                {publishedResultsCount}
              </p>
              <p className="text-xs text-zinc-500 mt-1">4BOTZ positions &amp; stats</p>
            </button>
          </div>
        </div>
      </section>

      {/* Player Leaderboard (directly below Hero View Scrims & View Tournaments) */}
      <section id="player-leaderboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="Player Leaderboard"
          subtitle="Top Free Fire MAX individual performers ranked by points, kills, booyahs, and MVPs"
          action={
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-400 hover:text-orange-300 transition-colors cursor-pointer"
            >
              Full Leaderboard <ArrowRight className="w-4 h-4" />
            </button>
          }
        />

        {loading ? (
          <div className="h-36 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
        ) : topPlayers.length === 0 ? (
          <EmptyState
            title="No Players Ranked Yet"
            description="Individual player rankings published by the 4B ESPORTS admin will appear here automatically."
          />
        ) : (
          <div className="overflow-x-auto border border-white/10 rounded-lg bg-[#111114]">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-right">Matches</th>
                  <th className="py-3 px-4 text-right">Kills</th>
                  <th className="py-3 px-4 text-right">Booyahs</th>
                  <th className="py-3 px-4 text-right">MVPs</th>
                  <th className="py-3 px-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-sm">
                {topPlayers.map((player) => (
                  <tr key={player.id} className="hover:bg-white/[0.025]">
                    <td
                      className={`py-3 px-4 font-mono font-semibold ${
                        player.rank === 1
                          ? 'text-orange-400'
                          : player.rank === 2
                          ? 'text-zinc-200'
                          : player.rank === 3
                          ? 'text-amber-600'
                          : 'text-zinc-400'
                      }`}
                    >
                      #{player.rank}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {player.avatarUrl ? (
                          <SafeImage
                            src={player.avatarUrl}
                            alt={player.playerName}
                            className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-zinc-500" />
                          </div>
                        )}
                        <div className="whitespace-nowrap">
                          <p className="font-medium text-white">{player.playerName}</p>
                          {player.inGameUid && (
                            <p className="text-[11px] font-mono text-zinc-500">
                              UID: {player.inGameUid}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">{player.teamName || '—'}</td>
                    <td className="py-3 px-4 text-xs text-zinc-400">{player.role || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-400 tabular-nums">
                      {player.matchesPlayed}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">
                      {player.kills}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400 tabular-nums">
                      {player.booyahs}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300 tabular-nums">
                      {player.mvpCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white tabular-nums">
                      {player.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Featured Competitive Divisions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <button
            type="button"
            onClick={() => onNavigate('scrims')}
            className="group esports-card rounded-lg overflow-hidden text-left flex flex-col cursor-pointer"
          >
            <div className="relative h-48 overflow-hidden">
              <SafeImage
                src={BRAND_ASSETS.freeScrimsEsports}
                alt="Competitive squad practicing in free scrims"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-xs font-mono text-orange-400 uppercase tracking-wider">Daily Practice</span>
              <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">
                Free Scrims
              </h3>
              <p className="text-sm text-zinc-400 mt-2 flex-1">
                Sharpen rotations across Bermuda, Purgatory, and Kalahari in structured daily lobbies.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 mt-4 group-hover:text-orange-400 transition-colors">
                Browse Free Scrims <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scrims')}
            className="group esports-card rounded-lg overflow-hidden text-left flex flex-col cursor-pointer"
          >
            <div className="relative h-48 overflow-hidden">
              <SafeImage
                src={BRAND_ASSETS.paidScrimsEsports}
                alt="Esports championship stage for paid scrims"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-xs font-mono text-orange-400 uppercase tracking-wider">Prize Lobbies</span>
              <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">
                Paid Scrims
              </h3>
              <p className="text-sm text-zinc-400 mt-2 flex-1">
                Transparent entry fees, structured prize pools, and verified payout distribution.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 mt-4 group-hover:text-orange-400 transition-colors">
                View Paid Scrims <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tournaments')}
            className="group esports-card rounded-lg overflow-hidden text-left flex flex-col cursor-pointer"
          >
            <div className="relative h-48 overflow-hidden">
              <SafeImage
                src={BRAND_ASSETS.tournamentTrophy}
                alt="4B ESPORTS championship trophy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/35 to-transparent" />
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-xs font-mono text-orange-400 uppercase tracking-wider">Championship Tier</span>
              <h3 className="font-display text-2xl font-bold uppercase text-white mt-1">
                Tournaments
              </h3>
              <p className="text-sm text-zinc-400 mt-2 flex-1">
                Multi-stage Free Fire MAX cups with official points tables, rulesets, and winner archives.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 mt-4 group-hover:text-orange-400 transition-colors">
                Explore Tournaments <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* B. Today's Matches */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="Today's Matches"
          subtitle={`Scheduled for ${formatISTDate(todayIst)} · All times in IST`}
          action={
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search matches or map…"
                aria-label="Search matches"
                className="w-full pl-9 pr-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>
          }
        />

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-44 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
            ))}
          </div>
        ) : todaysMatches.length === 0 ? (
          <EmptyState
            title="No Matches Scheduled for Today"
            description="Check the upcoming schedule or scrims page for newly published Free Fire MAX lobbies."
            action={
              <button
                type="button"
                onClick={() => onNavigate('scrims')}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium rounded-md transition-colors cursor-pointer"
              >
                Browse Scrims Schedule
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {todaysMatches.map((match) => (
              <article
                key={match.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenDetail('match', match.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenDetail('match', match.id);
                  }
                }}
                className="esports-card rounded-lg p-5 flex flex-col text-left cursor-pointer hover:border-orange-500/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                    <span>Match {match.matchNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{match.matchType}</span>
                    <DemoMarker isDemo={match.isDemo} />
                  </div>
                  <MatchStatusText status={match.status} />
                </div>

                <h3 className="text-lg font-semibold text-white leading-snug mb-4">
                  {match.title}
                </h3>

                <div className="mt-auto space-y-2 text-xs text-zinc-400 border-t border-white/8 pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-orange-400" />
                      {formatISTTime(match.time)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      {match.map}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-zinc-500" />
                      {match.format}
                    </span>
                    {match.status === 'Completed' && match.winnerTeam && (
                      <span className="text-emerald-400 font-medium truncate max-w-[160px]">
                        Winner: {match.winnerTeam}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* C. Upcoming Matches */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title="Upcoming Matches"
          subtitle="Next scheduled fixtures across scrims and tournaments"
          action={
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className="text-sm font-medium text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 cursor-pointer"
            >
              Room Release Schedule <ArrowRight className="w-4 h-4" />
            </button>
          }
        />

        {upcomingMatches.length === 0 ? (
          <EmptyState
            title="No Upcoming Matches Posted"
            description="New lobbies published by the 4B ESPORTS admin appear here automatically."
          />
        ) : (
          <div className="overflow-x-auto border border-white/8 rounded-lg bg-[#111114]">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4 font-medium">Match</th>
                  <th className="py-3 px-4 font-medium">Date &amp; Time (IST)</th>
                  <th className="py-3 px-4 font-medium">Map</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Format</th>
                  <th className="py-3 px-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-sm">
                {upcomingMatches.map((m) => (
                  <tr
                    key={m.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenDetail('match', m.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenDetail('match', m.id);
                      }
                    }}
                    className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-medium text-white">
                      <span className="font-mono text-xs text-zinc-500 mr-2">{m.matchNumber}</span>
                      {m.title}
                      {m.isDemo && (
                        <span className="ml-2 text-[11px] font-mono text-amber-400 uppercase">Demo</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-zinc-300 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                        {formatISTDate(m.date)} · {formatISTTime(m.time)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-300">{m.map}</td>
                    <td className="py-3.5 px-4 text-zinc-400">{m.matchType}</td>
                    <td className="py-3.5 px-4 text-zinc-400">{m.format}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <MatchStatusText status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* D & E: Announcements + Latest Results */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <SectionHeading title="Latest Announcements" subtitle="Official updates &amp; rule notices" />
          {publishedAnnouncements.length === 0 ? (
            <EmptyState
              title="No Announcements Yet"
              description="Important schedule changes, rules, and tournament alerts will appear here."
            />
          ) : (
            <div className="space-y-4">
              {publishedAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenDetail('announcement', ann.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail('announcement', ann.id);
                    }
                  }}
                  className={`esports-card rounded-lg overflow-hidden cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                    ann.pinned ? 'border-orange-500/35' : ''
                  }`}
                >
                  {ann.imageUrl && (
                    <SafeImage
                      src={ann.imageUrl}
                      alt={ann.title}
                      className="w-full h-36 object-cover"
                    />
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-zinc-400 mb-2">
                      {ann.pinned && (
                        <span className="inline-flex items-center gap-1 text-orange-400 font-semibold">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      {ann.pinned && <span aria-hidden="true">·</span>}
                      <span>{ann.category}</span>
                      <DemoMarker isDemo={ann.isDemo} />
                    </div>
                    <h3 className="text-base font-semibold text-white mb-1.5">{ann.title}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed whitespace-pre-line line-clamp-3">
                      {ann.body}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-400 mt-3">
                      Read Full Post <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <SectionHeading
            title="Latest Results"
            subtitle="Recently completed lobbies and 4BOTZ ESPORTS positions"
            action={
              <button
                type="button"
                onClick={() => onNavigate('results')}
                className="text-sm font-medium text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 cursor-pointer"
              >
                Full Leaderboard <ArrowRight className="w-4 h-4" />
              </button>
            }
          />
          {latestResults.length === 0 ? (
            <EmptyState
              title="No Match Results Published"
              description="4BOTZ ESPORTS match positions and result screenshots will be displayed here once matches conclude."
            />
          ) : (
            <div className="space-y-4">
              {latestResults.map((res) => {
                const position = formatFourBotzPosition(res);
                return (
                <article
                  key={res.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenDetail('result', res.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail('result', res.id);
                    }
                  }}
                  className="esports-card rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-12 cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  {res.screenshotUrls && res.screenshotUrls[0] && (
                    <div className="sm:col-span-5 h-44 sm:h-auto">
                      <SafeImage
                        src={res.screenshotUrls[0]}
                        alt={`${res.matchTitle} result screenshot`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className={`${res.screenshotUrls?.[0] ? 'sm:col-span-7' : 'sm:col-span-12'} p-5 flex flex-col justify-between`}>
                    <div>
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 mb-2">
                        <span>{formatISTDate(res.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{res.map}</span>
                        <span aria-hidden="true">·</span>
                        <span>{res.matchType}</span>
                        <DemoMarker isDemo={res.isDemo} />
                      </div>
                      <h3 className="text-lg font-semibold text-white">{res.matchTitle}</h3>
                      <div className="mt-3 flex items-center gap-2 text-sm text-emerald-400 font-semibold">
                        <Trophy className="w-4 h-4 shrink-0" />
                        <span>
                          4BOTZ ESPORTS: {position || 'Position not set'}
                        </span>
                      </div>
                      {(res.mvpPlayer || (typeof res.winnerKills === 'number' && res.winnerKills > 0)) && (
                        <p className="text-xs text-zinc-400 mt-1">
                          {res.mvpPlayer && (
                            <>
                              MVP: <span className="text-zinc-200">{res.mvpPlayer}</span>
                            </>
                          )}
                          {res.mvpPlayer && typeof res.winnerKills === 'number' && res.winnerKills > 0 && ' · '}
                          {typeof res.winnerKills === 'number' && res.winnerKills > 0 && `${res.winnerKills} Team Kills`}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      <span className="text-xs font-semibold text-orange-400 inline-flex items-center gap-1">
                        View Full Result <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      {res.tournamentId && onSelectTournament && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTournament(res.tournamentId!);
                          }}
                          className="text-xs font-semibold text-zinc-400 hover:text-orange-300 cursor-pointer"
                        >
                          Tournament Details →
                        </button>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
