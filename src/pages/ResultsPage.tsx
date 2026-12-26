import { useMemo, useState } from 'react';
import { ArrowRight, Image as ImageIcon, Search, Trophy, User } from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import {
  buildLeaderboardFromResults,
  formatFourBotzPosition,
  formatISTDate,
  matchesMapFilter,
  sortPlayerLeaderboard,
} from '../utils/esportsUtils';
import { FREE_FIRE_MAPS, PLAYER_ROLES, type DetailKind } from '../types/esports';
import { SafeImage } from '../components/SafeImage';
import { DemoMarker, EmptyState, SectionHeading } from '../components/UiHelpers';

interface ResultsPageProps {
  onOpenDetail: (kind: DetailKind, id: string) => void;
}

export function ResultsPage({ onOpenDetail }: ResultsPageProps) {
  const { results, playerLeaderboard, loading } = useEsportsData();
  const [search, setSearch] = useState('');
  const [mapFilter, setMapFilter] = useState('All');
  const [playerSearch, setPlayerSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  const publishedResults = useMemo(
    () => results.filter((r) => r.published),
    [results]
  );

  const rankedPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    const sorted = sortPlayerLeaderboard(playerLeaderboard.filter((p) => p.published));
    return sorted.filter((p) => {
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      if (
        q &&
        !p.playerName.toLowerCase().includes(q) &&
        !(p.teamName || '').toLowerCase().includes(q) &&
        !(p.inGameUid || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [playerLeaderboard, playerSearch, roleFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedResults.filter((r) => {
      if (!matchesMapFilter(r.map, mapFilter)) return false;
      const pos = formatFourBotzPosition(r) || '';
      const hasMatchingTeam = r.rankings?.some((row) =>
        row.teamName.toLowerCase().includes(q)
      );
      if (
        q &&
        !r.matchTitle.toLowerCase().includes(q) &&
        !pos.toLowerCase().includes(q) &&
        !hasMatchingTeam
      ) {
        return false;
      }
      return true;
    });
  }, [publishedResults, search, mapFilter]);

  const leaderboard = useMemo(
    () => buildLeaderboardFromResults(publishedResults),
    [publishedResults]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="border-b border-white/8 pb-8">
        <h1 className="font-display text-5xl font-bold uppercase tracking-wide text-white">
          Results &amp; Leaderboard
        </h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
          Verified match screenshots, 4BOTZ ESPORTS match positions, individual player rankings, and overall 4B ESPORTS standings.
        </p>
      </div>

      {/* Player Leaderboard */}
      <section className="space-y-6">
        <SectionHeading
          title="Player Leaderboard"
          subtitle="Top Free Fire MAX individual performers ranked by points, kills, booyahs, and MVPs"
          action={
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={playerSearch}
                  onChange={(e) => setPlayerSearch(e.target.value)}
                  placeholder="Search player, UID, or team…"
                  aria-label="Search players"
                  className="w-64 pl-9 pr-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter players by role"
                className="px-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-zinc-200 focus:outline-none focus:border-red-500"
              >
                <option value="All">All Roles</option>
                {PLAYER_ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          }
        />

        {loading ? (
          <div className="h-44 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
        ) : rankedPlayers.length === 0 ? (
          <EmptyState
            title="Player Leaderboard Coming Soon"
            description="Individual player rankings published by the 4B ESPORTS admin will appear here automatically."
          />
        ) : (
          <div className="space-y-5">
            {/* Top 3 Highlight */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {rankedPlayers.slice(0, 3).map((player) => (
                <div
                  key={player.id}
                  className={`esports-card rounded-lg p-5 flex items-center gap-4 ${
                    player.rank === 1 ? 'border-orange-500/45 bg-gradient-to-br from-[#1b130d] to-[#111114]' : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    {player.avatarUrl ? (
                      <SafeImage
                        src={player.avatarUrl}
                        alt={player.playerName}
                        className="w-14 h-14 rounded-full object-cover border border-white/15"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center">
                        <User className="w-6 h-6 text-zinc-500" />
                      </div>
                    )}
                    <span
                      className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-bold border ${
                        player.rank === 1
                          ? 'bg-orange-500 text-zinc-950 border-orange-300'
                          : 'bg-zinc-900 text-zinc-200 border-white/20'
                      }`}
                    >
                      {player.rank}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl font-bold uppercase text-white truncate leading-tight">
                      {player.playerName}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">
                      {player.teamName || 'Free Agent'}
                      {player.role ? ` · ${player.role}` : ''}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs font-mono">
                      <span className="text-orange-400 font-semibold">{player.points} pts</span>
                      <span className="text-zinc-300">{player.kills} kills</span>
                      <span className="text-emerald-400">{player.booyahs} W</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Full Table */}
            <div className="overflow-x-auto border border-white/8 rounded-lg bg-[#111114]">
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
                  {rankedPlayers.map((player) => (
                    <tr key={player.id} className="hover:bg-white/[0.025]">
                      <td className="py-3 px-4 font-mono font-semibold text-orange-400">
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
                          <div>
                            <p className="font-medium text-white">
                              {player.playerName}
                              {player.isDemo && (
                                <span className="ml-2 text-[10px] font-mono text-amber-400 uppercase">Demo</span>
                              )}
                            </p>
                            {player.inGameUid && (
                              <p className="text-[11px] font-mono text-zinc-500">UID: {player.inGameUid}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{player.teamName || '—'}</td>
                      <td className="py-3 px-4 text-xs text-zinc-400">{player.role || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono text-zinc-400 tabular-nums">{player.matchesPlayed}</td>
                      <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">{player.kills}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-400 tabular-nums">{player.booyahs}</td>
                      <td className="py-3 px-4 text-right font-mono text-zinc-300 tabular-nums">{player.mvpCount}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white tabular-nums">{player.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Team Leaderboard */}
      <section>
        <SectionHeading
          title="Team Standings"
          subtitle="Aggregated across all published match results"
        />
        {loading ? (
          <div className="h-44 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
        ) : leaderboard.length === 0 ? (
          <EmptyState
            title="Leaderboard Not Populated Yet"
            description="Once the administrator posts match results with team rankings, overall standings will calculate here automatically."
          />
        ) : (
          <div className="overflow-x-auto border border-white/8 rounded-lg bg-[#111114]">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-white/8 text-xs font-mono uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4 text-right">Matches</th>
                  <th className="py-3 px-4 text-right">Booyahs</th>
                  <th className="py-3 px-4 text-right">Placement Pts</th>
                  <th className="py-3 px-4 text-right">Kill Pts</th>
                  <th className="py-3 px-4 text-right">Total Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-sm">
                {leaderboard.map((row) => (
                  <tr key={row.teamName} className="hover:bg-white/[0.025]">
                    <td className="py-3 px-4 font-mono font-semibold text-orange-400">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-4 font-medium text-white">{row.teamName}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-400">{row.matchesPlayed}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400">{row.booyahs}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300">{row.placementPts}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300">{row.killPts}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">{row.totalPts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Match Result Gallery */}
      <section className="space-y-6">
        <SectionHeading
          title="Match Result Gallery"
          subtitle="Click any screenshot to inspect in full view"
          action={
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search lobby or position…"
                  aria-label="Search results"
                  className="pl-9 pr-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <select
                value={mapFilter}
                onChange={(e) => setMapFilter(e.target.value)}
                aria-label="Filter results by map"
                className="px-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-zinc-200 focus:outline-none focus:border-red-500"
              >
                <option value="All">All Maps</option>
                {FREE_FIRE_MAPS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          }
        />

        {filtered.length === 0 ? (
          <EmptyState
            title="No Results Match Your Filter"
            description="Completed match breakdowns and uploaded screenshots will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filtered.map((res) => (
              <article
                key={res.id}
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('a, button')) return;
                  onOpenDetail('result', res.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenDetail('result', res.id);
                  }
                }}
                className="esports-card rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                {res.screenshotUrls && res.screenshotUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-1 bg-black">
                    {res.screenshotUrls.slice(0, 2).map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className={`${res.screenshotUrls!.length === 1 ? 'col-span-2' : ''} relative h-48 overflow-hidden group`}
                      >
                        <SafeImage
                          src={url}
                          alt={`${res.matchTitle} screenshot`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute bottom-2 right-2 p-1.5 bg-black/70 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity">
                          <ImageIcon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 mb-1.5">
                      <span>{formatISTDate(res.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.map}</span>
                      <span aria-hidden="true">·</span>
                      <span>{res.matchType}</span>
                      <DemoMarker isDemo={res.isDemo} />
                    </div>
                    <h3 className="font-display text-2xl font-bold uppercase text-white">
                      {res.matchTitle}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                        <Trophy className="w-4 h-4" />
                        4BOTZ ESPORTS: {formatFourBotzPosition(res) || 'Position not set'}
                      </span>
                      {typeof res.teamPlacementPts === 'number' && (
                        <span className="text-xs font-mono text-zinc-300">{res.teamPlacementPts} Pos Pts</span>
                      )}
                      {typeof res.teamBooyahs === 'number' && res.teamBooyahs > 0 && (
                        <span className="text-xs font-mono text-emerald-400">{res.teamBooyahs} Booyah{res.teamBooyahs === 1 ? '' : 's'}</span>
                      )}
                      {typeof res.winnerKills === 'number' && res.winnerKills > 0 && (
                        <span className="text-xs font-mono text-zinc-300">{res.winnerKills} Kills</span>
                      )}
                      {res.mvpPlayer && (
                        <span className="text-xs text-zinc-400">MVP: {res.mvpPlayer}</span>
                      )}
                    </div>
                  </div>

                  {res.rankings && res.rankings.length > 0 && (
                    <div className="border-t border-white/8 pt-3 overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-zinc-500 font-mono uppercase">
                            <th className="py-1.5 text-left">#</th>
                            <th className="py-1.5 text-left">Team</th>
                            <th className="py-1.5 text-right">Booyah</th>
                            <th className="py-1.5 text-right">Kills</th>
                            <th className="py-1.5 text-right">Pos Pts</th>
                            <th className="py-1.5 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {res.rankings.map((row) => (
                            <tr key={`${row.rank}-${row.teamName}`}>
                              <td className="py-1.5 font-mono text-zinc-400">{row.rank}</td>
                              <td className="py-1.5 text-zinc-200 font-medium">{row.teamName}</td>
                              <td className="py-1.5 text-right font-mono text-emerald-400">
                                {typeof row.booyahs === 'number' ? row.booyahs : row.rank === 1 ? 1 : 0}
                              </td>
                              <td className="py-1.5 text-right font-mono text-zinc-400">{row.kills}</td>
                              <td className="py-1.5 text-right font-mono text-zinc-400">{row.placementPts}</td>
                              <td className="py-1.5 text-right font-mono font-semibold text-white">{row.totalPts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {res.notes && (
                    <p className="text-xs text-zinc-400 border-t border-white/8 pt-3 line-clamp-2">{res.notes}</p>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 mt-auto pt-3 border-t border-white/8">
                    View Full Result &amp; Images <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
