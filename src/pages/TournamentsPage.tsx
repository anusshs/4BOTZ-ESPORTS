import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Search,
  Trophy,
} from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import { formatISTDate } from '../utils/esportsUtils';
import { SafeImage } from '../components/SafeImage';
import { LinkifiedText } from '../components/LinkifiedText';
import { DemoMarker, EmptyState, MatchStatusText } from '../components/UiHelpers';
import { BRAND_ASSETS } from '../data/demoSeedData';

interface TournamentsPageProps {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function TournamentsPage({ selectedId, onSelect }: TournamentsPageProps) {
  const { tournaments, loading } = useEsportsData();
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Ongoing' | 'Completed'>('All');
  const [search, setSearch] = useState('');

  const published = useMemo(
    () => tournaments.filter((t) => t.published),
    [tournaments]
  );

  const selected = useMemo(
    () => (selectedId ? published.find((t) => t.id === selectedId) ?? null : null),
    [published, selectedId]
  );

  useEffect(() => {
    if (selectedId && !loading && !selected) {
      onSelect(null);
    }
  }, [selectedId, loading, selected, onSelect]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return published.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.format.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [published, statusFilter, search]);

  if (selected) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Tournaments
        </button>

        <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#111114]">
          <div className="h-64 sm:h-80 relative">
            <SafeImage
              src={selected.posterUrl || BRAND_ASSETS.tournamentTrophy}
              alt={selected.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-[#111114]/55 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 mb-2">
                  <MatchStatusText status={selected.status} />
                  <span className="text-xs font-mono text-zinc-300">
                    {formatISTDate(selected.date)}
                    {selected.endDate ? ` – ${formatISTDate(selected.endDate)}` : ''}
                  </span>
                  <DemoMarker isDemo={selected.isDemo} />
                </div>
                <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-none">
                  {selected.name}
                </h1>
                <p className="text-sm text-zinc-300 mt-2">{selected.format}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 border-t border-white/8 divide-y md:divide-y-0 md:divide-x divide-white/8">
            <div className="p-5">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Prize Pool</p>
              <p className="font-mono text-xl font-semibold text-orange-400 mt-1">{selected.prizePool}</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Entry Fee</p>
              <p className="font-mono text-xl font-semibold text-white mt-1">{selected.entryFee}</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Reg. Deadline</p>
              <p className="text-sm font-medium text-zinc-200 mt-1">
                {selected.registrationDeadline || 'See schedule'}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Winner</p>
              <p className="text-sm font-semibold text-emerald-400 mt-1">
                {selected.winnerTeam || 'To be decided'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <section className="esports-card rounded-lg p-6">
              <h2 className="font-display text-2xl font-bold uppercase text-white mb-3">
                Rules &amp; Regulations
              </h2>
              <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                <LinkifiedText text={selected.rules} />
              </p>
            </section>

            <section className="esports-card rounded-lg p-6">
              <h2 className="font-display text-2xl font-bold uppercase text-white mb-3">
                Team Eligibility
              </h2>
              <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                <LinkifiedText text={selected.eligibility} />
              </p>
            </section>

            {selected.scheduleNotes && (
              <section className="esports-card rounded-lg p-6">
                <h2 className="font-display text-2xl font-bold uppercase text-white mb-3">
                  Match Schedule
                </h2>
                <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                  <LinkifiedText text={selected.scheduleNotes} />
                </p>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {selected.pointsTable && selected.pointsTable.length > 0 && (
              <section className="esports-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-white/8 flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold uppercase text-white">
                    Points Table
                  </h2>
                  <Trophy className="w-5 h-5 text-orange-400" />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/8 text-zinc-500 font-mono uppercase">
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Team</th>
                        <th className="py-2.5 px-2 text-right">MP</th>
                        <th className="py-2.5 px-2 text-right">W</th>
                        <th className="py-2.5 px-2 text-right">Kills</th>
                        <th className="py-2.5 px-3 text-right">Pts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {selected.pointsTable.map((row) => (
                        <tr key={`${row.rank}-${row.teamName}`}>
                          <td className="py-2.5 px-3 font-mono text-zinc-400">{row.rank}</td>
                          <td className="py-2.5 px-3 font-medium text-white">{row.teamName}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-zinc-400">{row.matchesPlayed}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-orange-400">{row.booyahs}</td>
                          <td className="py-2.5 px-2 text-right font-mono text-zinc-300">{row.killPts}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-white">{row.totalPts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {selected.winnerTeam && (
              <section className="esports-card rounded-lg p-6">
                <h2 className="font-display text-2xl font-bold uppercase text-white mb-3">
                  Champions
                </h2>
                <p className="text-base font-semibold text-emerald-400">
                  1st · {selected.winnerTeam}
                </p>
                {selected.runnerUpTeam && (
                  <p className="text-sm text-zinc-300 mt-1">
                    2nd · {selected.runnerUpTeam}
                  </p>
                )}
              </section>
            )}

            {selected.galleryUrls && selected.galleryUrls.length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  Event Gallery
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {selected.galleryUrls.map((url, idx) => (
                    <SafeImage
                      key={`${url}-${idx}`}
                      src={url}
                      alt={`${selected.name} screenshot ${idx + 1}`}
                      className="w-full h-32 object-cover rounded-md border border-white/8"
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/8 pb-8">
        <div>
          <h1 className="font-display text-5xl font-bold uppercase tracking-wide text-white">
            Tournaments
          </h1>
          <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
            Official 4B ESPORTS Free Fire MAX championships. Click any tournament to view rules, schedules, and points tables.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 bg-[#111114] border border-white/10 rounded-lg self-start gap-1">
          {(['All', 'Upcoming', 'Ongoing', 'Completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tournaments…"
          aria-label="Search tournaments"
          className="w-full pl-9 pr-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No Tournaments Listed"
          description="Published Free Fire MAX tournaments will appear here as soon as they are announced by the 4B ESPORTS admin."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((t) => (
            <article
              key={t.id}
              role="button"
              tabIndex={0}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, a')) return;
                onSelect(t.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(t.id);
                }
              }}
              className="esports-card rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <div className="relative h-48">
                <SafeImage
                  src={t.posterUrl || BRAND_ASSETS.tournamentTrophy}
                  alt={t.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111114] via-transparent to-transparent" />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                    <Calendar className="w-3.5 h-3.5 text-orange-400" />
                    <span>{formatISTDate(t.date)}</span>
                    <DemoMarker isDemo={t.isDemo} />
                  </div>
                  <MatchStatusText status={t.status} />
                </div>

                <h2 className="font-display text-2xl font-bold uppercase text-white leading-tight">
                  {t.name}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">{t.format}</p>

                <div className="grid grid-cols-2 gap-3 mt-4 py-3 border-y border-white/8">
                  <div>
                    <p className="text-[11px] uppercase text-zinc-500">Prize Pool</p>
                    <p className="font-mono text-sm font-semibold text-orange-400">{t.prizePool}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase text-zinc-500">Entry Fee</p>
                    <p className="font-mono text-sm font-semibold text-white">{t.entryFee}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelect(t.id)}
                  className="mt-4 w-full py-2.5 bg-white/8 hover:bg-red-600 text-white text-xs font-semibold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
                >
                  View Details &amp; Rules
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
