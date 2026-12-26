import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import { formatISTDate, formatISTTime } from '../utils/esportsUtils';
import { BRAND_ASSETS } from '../data/demoSeedData';
import { MATCH_FORMATS, type DetailKind } from '../types/esports';
import { SafeImage } from '../components/SafeImage';
import { LinkifiedText } from '../components/LinkifiedText';
import { DemoMarker, EmptyState, MatchStatusText } from '../components/UiHelpers';

interface ScrimsPageProps {
  onOpenDetail: (kind: DetailKind, id: string) => void;
}

export function ScrimsPage({ onOpenDetail }: ScrimsPageProps) {
  const { freeScrims, paidScrims, loading } = useEsportsData();
  const [category, setCategory] = useState<'free' | 'paid'>('free');
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('');

  const filteredFree = useMemo(() => {
    const q = search.trim().toLowerCase();
    return freeScrims.filter((s) => {
      if (!s.published) return false;
      if (formatFilter !== 'All' && s.format !== formatFilter) return false;
      if (dateFilter && s.date !== dateFilter) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.map.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [freeScrims, search, formatFilter, dateFilter]);

  const filteredPaid = useMemo(() => {
    const q = search.trim().toLowerCase();
    return paidScrims.filter((s) => {
      if (!s.published) return false;
      if (formatFilter !== 'All' && s.format !== formatFilter) return false;
      if (dateFilter && s.date !== dateFilter) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.map.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [paidScrims, search, formatFilter, dateFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/8 pb-8">
        <div>
          <h1 className="font-display text-5xl font-bold uppercase tracking-wide text-white">
            4B Scrims
          </h1>
          <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
            Daily competitive Free Fire MAX practice lobbies and prize-pool paid scrims. All match timings are shown in IST.
          </p>
        </div>

        {/* Category Switch */}
        <div
          className="inline-flex p-1 bg-[#111114] border border-white/10 rounded-lg self-start"
          role="tablist"
          aria-label="Scrim categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={category === 'free'}
            onClick={() => setCategory('free')}
            className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              category === 'free'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Free Scrims ({filteredFree.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === 'paid'}
            onClick={() => setCategory('paid')}
            className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              category === 'paid'
                ? 'bg-orange-500 text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Paid Scrims ({filteredPaid.length})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by lobby title or map…"
            aria-label="Search scrims"
            className="w-full pl-9 pr-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>
        <select
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          aria-label="Filter by format"
          className="px-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-zinc-200 focus:outline-none focus:border-red-500"
        >
          <option value="All">All Formats</option>
          {MATCH_FORMATS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
          className="px-3 py-2 bg-[#111114] border border-white/10 rounded-md text-sm text-zinc-200 focus:outline-none focus:border-red-500"
        />
        {(search || formatFilter !== 'All' || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFormatFilter('All');
              setDateFilter('');
            }}
            className="px-3 py-2 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-72 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
          ))}
        </div>
      ) : category === 'free' ? (
        filteredFree.length === 0 ? (
          <EmptyState
            title="No Free Scrims Scheduled"
            description="There are currently no published free scrims matching your filter. Check back before daily evening slots open."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredFree.map((scrim) => {
              const rawImg = scrim.imageUrls?.[0];
              const coverSrc =
                !rawImg || rawImg.includes('map_bermuda_poster_')
                  ? BRAND_ASSETS.freeScrimsEsports
                  : rawImg;
              return (
                <article
                  key={scrim.id}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a, button')) return;
                    onOpenDetail('free-scrim', scrim.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail('free-scrim', scrim.id);
                    }
                  }}
                  className="esports-card rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  <SafeImage
                    src={coverSrc}
                    alt={scrim.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                        <span>Free Scrim</span>
                        <span aria-hidden="true">·</span>
                        <span>{scrim.slots} Slots</span>
                        <DemoMarker isDemo={scrim.isDemo} />
                      </div>
                      <MatchStatusText status={scrim.status} />
                    </div>
                    <h2 className="font-display text-2xl font-bold uppercase text-white">
                      {scrim.title}
                    </h2>

                    <div className="grid grid-cols-3 gap-3 mt-4 py-3 border-y border-white/8 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        {formatISTDate(scrim.date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                        {formatISTTime(scrim.time)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        {scrim.map}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-zinc-400 mt-4 mb-1 inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-zinc-500" />
                      Format: {scrim.format} · Registration Instructions
                    </p>
                    <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed flex-1">
                      <LinkifiedText text={scrim.registrationInstructions} />
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 mt-4 pt-3 border-t border-white/8">
                      View Full Details &amp; Image <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredPaid.length === 0 ? (
        <EmptyState
          title="No Paid Scrims Scheduled"
          description="Upcoming prize-pool lobbies will be listed here with entry fees, prize splits, and verified instructions."
        />
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-[#111114] border border-orange-500/25 text-xs text-zinc-300">
            <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              4B ESPORTS never collects or stores sensitive banking credentials, card details, or OTPs on this website. Follow only official administrator payment instructions published inside each lobby card.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPaid.map((scrim) => {
              const rawImg = scrim.imageUrls?.[0];
              const coverSrc =
                !rawImg || rawImg.includes('map_purgatory_poster_')
                  ? BRAND_ASSETS.paidScrimsEsports
                  : rawImg;
              return (
                <article
                  key={scrim.id}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a, button')) return;
                    onOpenDetail('paid-scrim', scrim.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail('paid-scrim', scrim.id);
                    }
                  }}
                  className="esports-card rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                >
                  <SafeImage
                    src={coverSrc}
                    alt={scrim.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                        <span>Paid Scrim</span>
                        <span aria-hidden="true">·</span>
                        <span>{scrim.slots} Slots</span>
                        <DemoMarker isDemo={scrim.isDemo} />
                      </div>
                      <MatchStatusText status={scrim.registrationStatus} />
                    </div>

                    <h2 className="font-display text-2xl font-bold uppercase text-white">
                      {scrim.title}
                    </h2>

                    <div className="grid grid-cols-2 gap-4 mt-4 p-3.5 rounded-md bg-white/[0.03] border border-white/8">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">Entry Fee</p>
                        <p className="font-mono text-lg font-semibold text-white mt-0.5">
                          {scrim.entryFee}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500">Prize Pool</p>
                        <p className="font-mono text-lg font-semibold text-orange-400 mt-0.5">
                          {scrim.prizePool}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-xs font-mono text-zinc-300">
                      <span>{formatISTDate(scrim.date)}</span>
                      <span aria-hidden="true" className="text-zinc-600">·</span>
                      <span>{formatISTTime(scrim.time)}</span>
                      <span aria-hidden="true" className="text-zinc-600">·</span>
                      <span>{scrim.map} ({scrim.format})</span>
                    </div>

                    {scrim.prizeDistribution && (
                      <div className="mt-4 pt-3 border-t border-white/8">
                        <p className="text-xs font-semibold text-zinc-300 mb-1">Prize Distribution</p>
                        <p className="text-sm text-zinc-400 whitespace-pre-line">
                          <LinkifiedText text={scrim.prizeDistribution} />
                        </p>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-white/8 flex-1">
                      <p className="text-xs font-semibold text-zinc-300 mb-1">Registration &amp; Payment Instructions</p>
                      <p className="text-sm text-zinc-400 whitespace-pre-line leading-relaxed">
                        <LinkifiedText text={scrim.paymentInstructions} />
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 mt-4 pt-3 border-t border-white/8">
                      View Full Details &amp; Image <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
