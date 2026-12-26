import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  KeyRound,
  Lock,
  MapPin,
  Maximize2,
  Pin,
  ShieldCheck,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import { useAuth } from '../context/AuthContext';
import type { DetailKind, PublicPage } from '../types/esports';
import {
  computeCountdown,
  computeFreeFirePlacementPoints,
  formatFourBotzPosition,
  formatISTDate,
  formatISTTime,
  isRoomReleased,
  isRoomVisibleToPublic,
  parsePositionRank,
} from '../utils/esportsUtils';
import { BRAND_ASSETS } from '../data/demoSeedData';
import { SafeImage } from '../components/SafeImage';
import { LinkifiedText } from '../components/LinkifiedText';
import { DemoMarker, EmptyState, MatchStatusText } from '../components/UiHelpers';

interface DetailPageProps {
  kind: DetailKind;
  id: string;
  onNavigate: (page: PublicPage) => void;
  onOpenDetail: (kind: DetailKind, id: string) => void;
}

const BACK_TARGET: Record<DetailKind, { page: PublicPage; label: string }> = {
  match: { page: 'home', label: 'Back to Home' },
  'free-scrim': { page: 'scrims', label: 'Back to Scrims' },
  'paid-scrim': { page: 'scrims', label: 'Back to Scrims' },
  room: { page: 'rooms', label: 'Back to Match Rooms' },
  tournament: { page: 'tournaments', label: 'Back to Tournaments' },
  announcement: { page: 'home', label: 'Back to Home' },
  result: { page: 'results', label: 'Back to Results' },
};

function FullImageGallery({
  urls,
  altPrefix,
  onZoom,
  title = 'Images',
}: {
  urls: string[];
  altPrefix: string;
  onZoom: (url: string) => void;
  title?: string;
}) {
  if (urls.length === 0) return null;
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold uppercase text-white">
          {title}
        </h2>
        <span className="text-xs font-mono text-zinc-500">
          Tap image for full screen
        </span>
      </div>
      <div className="space-y-4">
        {urls.map((url, idx) => (
          <button
            key={`${url}-${idx}`}
            type="button"
            onClick={() => onZoom(url)}
            aria-label={`Open full view of ${altPrefix} image ${idx + 1}`}
            className="group relative block w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0e] text-left cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <SafeImage
              src={url}
              alt={`${altPrefix} image ${idx + 1}`}
              className="w-full h-auto max-h-none object-contain mx-auto block"
            />
            <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/75 border border-white/15 text-xs text-white opacity-90 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="w-3.5 h-3.5" />
              Full View
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function DetailPage({
  kind,
  id,
  onNavigate,
  onOpenDetail,
}: DetailPageProps) {
  const {
    matches,
    freeScrims,
    paidScrims,
    roomDetails,
    tournaments,
    announcements,
    results,
    loading,
    nowMs,
  } = useEsportsData();
  const { isAdmin } = useAuth();
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [kind, id]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxUrl]);

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(
        () => setCopiedKey((prev) => (prev === key ? null : prev)),
        2000
      );
    } catch {
      // Fallback ignored in restricted frames
    }
  };

  const back = BACK_TARGET[kind];

  const handleBack = () => {
    onNavigate(back.page);
  };

  const backButton = (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" />
      {back.label}
    </button>
  );

  const lightbox = lightboxUrl ? (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={() => setLightboxUrl(null)}
    >
      <button
        type="button"
        onClick={() => setLightboxUrl(null)}
        aria-label="Close full image preview"
        className="absolute top-5 right-5 p-2.5 bg-zinc-900 border border-white/15 rounded-md text-white hover:bg-red-600 transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <SafeImage
        src={lightboxUrl}
        alt="Full screen image"
        className="max-w-full max-h-[92vh] w-auto h-auto object-contain rounded-lg"
      />
    </div>
  ) : null;

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {backButton}
        <div className="h-64 rounded-xl bg-[#111114] border border-white/8 animate-pulse" />
        <div className="h-40 rounded-xl bg-[#111114] border border-white/8 animate-pulse" />
      </div>
    );
  }

  const notFound = (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      {backButton}
      <EmptyState
        title="Item Not Found"
        description="This post may have been unpublished, archived, or removed by the 4B ESPORTS administrator."
        action={
          <button
            type="button"
            onClick={handleBack}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            {back.label}
          </button>
        }
      />
    </div>
  );

  // 1. MATCH
  if (kind === 'match') {
    const match = matches.find((m) => m.id === id && (m.published || isAdmin));
    if (!match) return notFound;
    const images = match.imageUrls?.filter(Boolean) || [];

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="text-orange-400 font-semibold uppercase">Match {match.matchNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{match.matchType}</span>
            <span aria-hidden="true">·</span>
            <span>{match.format}</span>
            <MatchStatusText status={match.status} />
            <DemoMarker isDemo={match.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {match.title}
          </h1>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#111114] border border-white/10 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Date</p>
            <p className="font-mono text-zinc-200 mt-1 inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              {formatISTDate(match.date)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Time (IST)</p>
            <p className="font-mono text-zinc-200 mt-1 inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              {formatISTTime(match.time)}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Maps</p>
            <p className="text-zinc-200 mt-1 inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
              {match.map}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Format</p>
            <p className="text-zinc-200 mt-1 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              {match.format}
            </p>
          </div>
        </section>

        {match.winnerTeam && (
          <section className="esports-card rounded-xl p-6 flex items-center gap-3">
            <Trophy className="w-6 h-6 text-emerald-400 shrink-0" />
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500">Winner</p>
              <p className="text-xl font-semibold text-emerald-400">{match.winnerTeam}</p>
            </div>
          </section>
        )}

        {match.resultSummary && (
          <section className="esports-card rounded-xl p-6 space-y-2">
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Match Summary
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
              <LinkifiedText text={match.resultSummary} />
            </p>
          </section>
        )}

        {match.tournamentId && (
          <button
            type="button"
            onClick={() => onOpenDetail('tournament', match.tournamentId!)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/8 hover:bg-red-600 border border-white/10 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            View Linked Tournament Details
          </button>
        )}

        <FullImageGallery urls={images} altPrefix={match.title} onZoom={setLightboxUrl} title="Match Images" />
        {lightbox}
      </div>
    );
  }

  // 2. FREE SCRIM
  if (kind === 'free-scrim') {
    const scrim = freeScrims.find((s) => s.id === id && (s.published || isAdmin));
    if (!scrim) return notFound;
    const rawImages = scrim.imageUrls?.filter(Boolean) || [];
    const images =
      rawImages.length > 0
        ? rawImages.map((u) => (u.includes('map_bermuda_poster_') ? BRAND_ASSETS.freeScrimsEsports : u))
        : [BRAND_ASSETS.freeScrimsEsports];

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="text-orange-400 font-semibold uppercase">Free Scrim</span>
            <span aria-hidden="true">·</span>
            <span>{scrim.slots} Slots</span>
            <span aria-hidden="true">·</span>
            <span>{scrim.format}</span>
            <MatchStatusText status={scrim.status} />
            <DemoMarker isDemo={scrim.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {scrim.title}
          </h1>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#111114] border border-white/10 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Date</p>
            <p className="font-mono text-zinc-200 mt-1">{formatISTDate(scrim.date)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Time (IST)</p>
            <p className="font-mono text-orange-400 mt-1">{formatISTTime(scrim.time)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Maps</p>
            <p className="text-zinc-200 mt-1">{scrim.map}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Slots / Format</p>
            <p className="text-zinc-200 mt-1">{scrim.slots} · {scrim.format}</p>
          </div>
        </section>

        <section className="esports-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Registration Instructions
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={scrim.registrationInstructions} />
          </p>
        </section>

        <FullImageGallery urls={images} altPrefix={scrim.title} onZoom={setLightboxUrl} title="Scrim Poster & Images" />
        {lightbox}
      </div>
    );
  }

  // 3. PAID SCRIM
  if (kind === 'paid-scrim') {
    const scrim = paidScrims.find((s) => s.id === id && (s.published || isAdmin));
    if (!scrim) return notFound;
    const rawImages = scrim.imageUrls?.filter(Boolean) || [];
    const images =
      rawImages.length > 0
        ? rawImages.map((u) => (u.includes('map_purgatory_poster_') ? BRAND_ASSETS.paidScrimsEsports : u))
        : [BRAND_ASSETS.paidScrimsEsports];

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="text-orange-400 font-semibold uppercase">Paid Scrim</span>
            <span aria-hidden="true">·</span>
            <span>{scrim.slots} Slots</span>
            <span aria-hidden="true">·</span>
            <span>{scrim.format}</span>
            <MatchStatusText status={scrim.registrationStatus} />
            <DemoMarker isDemo={scrim.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {scrim.title}
          </h1>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#111114] border border-white/10 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Entry Fee</p>
            <p className="font-mono text-xl font-semibold text-white mt-1">{scrim.entryFee}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Prize Pool</p>
            <p className="font-mono text-xl font-semibold text-orange-400 mt-1">{scrim.prizePool}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Date &amp; Time (IST)</p>
            <p className="font-mono text-zinc-200 mt-1">{formatISTDate(scrim.date)}</p>
            <p className="font-mono text-xs text-orange-400">{formatISTTime(scrim.time)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Maps &amp; Format</p>
            <p className="text-zinc-200 mt-1">{scrim.map}</p>
            <p className="text-xs text-zinc-400">{scrim.slots} Slots · {scrim.format}</p>
          </div>
        </section>

        {scrim.prizeDistribution && (
          <section className="esports-card rounded-xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Prize Distribution
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
              <LinkifiedText text={scrim.prizeDistribution} />
            </p>
          </section>
        )}

        <section className="esports-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Registration &amp; Payment Instructions
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={scrim.paymentInstructions} />
          </p>
        </section>

        <div className="flex items-start gap-3 p-4 rounded-lg bg-[#111114] border border-orange-500/25 text-xs text-zinc-300">
          <ShieldCheck className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            4B ESPORTS never collects or stores sensitive banking credentials, card details, or OTPs on this website. Follow only official administrator payment instructions above.
          </p>
        </div>

        <FullImageGallery urls={images} altPrefix={scrim.title} onZoom={setLightboxUrl} title="Scrim Poster & Images" />
        {lightbox}
      </div>
    );
  }

  // 4. ROOM DETAIL
  if (kind === 'room') {
    const room = roomDetails.find(
      (r) => r.id === id && (isRoomVisibleToPublic(r, nowMs) || isAdmin)
    );
    if (!room) return notFound;
    const released = isRoomReleased(room, nowMs);
    const countdown = room.releaseAtIso
      ? computeCountdown(room.releaseAtIso, nowMs)
      : null;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="text-orange-400 font-semibold uppercase">Match Room</span>
            <span aria-hidden="true">·</span>
            <span>{formatISTDate(room.matchDate)}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-red-500" />
              {room.map}
            </span>
            <MatchStatusText status={released ? room.status : 'Scheduled'} />
            <DemoMarker isDemo={room.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {room.matchName}
          </h1>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-5 rounded-xl bg-[#111114] border border-white/10 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Room Opens</p>
            <p className="font-mono text-zinc-200 mt-1">{formatISTTime(room.roomOpenTime)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Match Starts</p>
            <p className="font-mono text-orange-400 mt-1">{formatISTTime(room.matchStartTime)}</p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Maps</p>
            <p className="text-zinc-200 mt-1">{room.map}</p>
          </div>
        </section>

        {!released && countdown && !countdown.expired ? (
          <section className="p-8 rounded-xl bg-[#111114] border border-orange-500/25 text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-xs text-orange-400 font-semibold uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              Credentials Locked Until Release
            </div>
            <p className="font-mono text-4xl font-semibold text-white tracking-wider">
              {countdown.label}
            </p>
            <p className="text-xs text-zinc-500 inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Automatically unlocks when timer hits 00:00:00
            </p>
          </section>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#111114] border border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider text-zinc-500 block">Room ID</span>
                <span className="font-mono text-2xl font-semibold text-white break-all block mt-1">
                  {room.roomId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(room.roomId, `${room.id}-id`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-md transition-colors shrink-0 cursor-pointer"
              >
                {copiedKey === `${room.id}-id` ? <><Check className="w-4 h-4" />Copied</> : <><Copy className="w-4 h-4" />Copy ID</>}
              </button>
            </div>
            <div className="p-5 rounded-xl bg-[#111114] border border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs uppercase tracking-wider text-zinc-500 inline-flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5" />
                  Password
                </span>
                <span className="font-mono text-2xl font-semibold text-orange-400 break-all block mt-1">
                  {room.roomPassword}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(room.roomPassword, `${room.id}-pw`)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded-md transition-colors shrink-0 cursor-pointer"
              >
                {copiedKey === `${room.id}-pw` ? <><Check className="w-4 h-4" />Copied</> : <><Copy className="w-4 h-4" />Copy</>}
              </button>
            </div>
          </section>
        )}

        {room.imageUrl && (
          <FullImageGallery urls={[room.imageUrl]} altPrefix={room.matchName} onZoom={setLightboxUrl} title="Room Banner" />
        )}
        {lightbox}
      </div>
    );
  }

  // 5. TOURNAMENT
  if (kind === 'tournament') {
    const tournament = tournaments.find((t) => t.id === id && (t.published || isAdmin));
    if (!tournament) return notFound;
    const poster = tournament.posterUrl || BRAND_ASSETS.tournamentTrophy;
    const gallery = tournament.galleryUrls?.filter(Boolean) || [];

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            <span className="text-orange-400 font-semibold uppercase">Tournament</span>
            <span aria-hidden="true">·</span>
            <span>
              {formatISTDate(tournament.date)}
              {tournament.endDate ? ` – ${formatISTDate(tournament.endDate)}` : ''}
            </span>
            <MatchStatusText status={tournament.status} />
            <DemoMarker isDemo={tournament.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {tournament.name}
          </h1>
          <p className="text-sm text-zinc-300">{tournament.format}</p>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 rounded-xl bg-[#111114] border border-white/10 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Prize Pool</p>
            <p className="font-mono text-xl font-semibold text-orange-400 mt-1">{tournament.prizePool}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Entry Fee</p>
            <p className="font-mono text-xl font-semibold text-white mt-1">{tournament.entryFee}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Reg. Deadline</p>
            <p className="text-zinc-200 mt-1">{tournament.registrationDeadline || 'See schedule'}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Winner</p>
            <p className="font-semibold text-emerald-400 mt-1">{tournament.winnerTeam || 'To be decided'}</p>
          </div>
        </section>

        <FullImageGallery urls={[poster]} altPrefix={tournament.name} onZoom={setLightboxUrl} title="Tournament Poster" />

        <section className="esports-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Rules &amp; Regulations
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={tournament.rules} />
          </p>
        </section>

        <section className="esports-card rounded-xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-bold uppercase text-white">
            Team Eligibility
          </h2>
          <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={tournament.eligibility} />
          </p>
        </section>

        {tournament.scheduleNotes && (
          <section className="esports-card rounded-xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Match Schedule Notes
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
              <LinkifiedText text={tournament.scheduleNotes} />
            </p>
          </section>
        )}

        {tournament.pointsTable && tournament.pointsTable.length > 0 && (
          <section className="esports-card rounded-xl overflow-hidden">
            <div className="p-5 border-b border-white/8 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase text-white">Points Table</h2>
              <Trophy className="w-5 h-5 text-orange-400" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[480px]">
                <thead>
                  <tr className="border-b border-white/8 text-xs text-zinc-500 font-mono uppercase">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-3 text-right">MP</th>
                    <th className="py-3 px-3 text-right">Booyah</th>
                    <th className="py-3 px-3 text-right">Pos Pts</th>
                    <th className="py-3 px-3 text-right">Kills</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {tournament.pointsTable.map((row) => (
                    <tr key={`${row.rank}-${row.teamName}`}>
                      <td className="py-3 px-4 font-mono text-zinc-400">{row.rank}</td>
                      <td className="py-3 px-4 font-medium text-white">{row.teamName}</td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-400">{row.matchesPlayed}</td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-400">{row.booyahs}</td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300">{row.placementPts}</td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-300">{row.killPts}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-white">{row.totalPts}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tournament.winnerTeam && (
          <section className="esports-card rounded-xl p-6 space-y-2">
            <h2 className="font-display text-2xl font-bold uppercase text-white">Champions</h2>
            <p className="text-lg font-semibold text-emerald-400">1st · {tournament.winnerTeam}</p>
            {tournament.runnerUpTeam && (
              <p className="text-base text-zinc-300">2nd · {tournament.runnerUpTeam}</p>
            )}
          </section>
        )}

        {gallery.length > 0 && (
          <FullImageGallery urls={gallery} altPrefix={tournament.name} onZoom={setLightboxUrl} title="Event Gallery" />
        )}
        {lightbox}
      </div>
    );
  }

  // 6. ANNOUNCEMENT
  if (kind === 'announcement') {
    const ann = announcements.find((a) => a.id === id && (a.published || isAdmin));
    if (!ann) return notFound;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {backButton}
        <header className="space-y-4 border-b border-white/10 pb-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
            {ann.pinned && (
              <span className="inline-flex items-center gap-1 text-orange-400 font-semibold uppercase">
                <Pin className="w-3.5 h-3.5" />
                Pinned
              </span>
            )}
            <span className="text-orange-400 font-semibold uppercase">{ann.category}</span>
            {ann.publishAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>{ann.publishAt.replace('T', ' ')}</span>
              </>
            )}
            <DemoMarker isDemo={ann.isDemo} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
            {ann.title}
          </h1>
        </header>

        {ann.imageUrl && (
          <FullImageGallery urls={[ann.imageUrl]} altPrefix={ann.title} onZoom={setLightboxUrl} title="Announcement Image" />
        )}

        <section className="esports-card rounded-xl p-6 sm:p-8">
          <p className="text-base text-zinc-200 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={ann.body} />
          </p>
        </section>

        {lightbox}
      </div>
    );
  }

  // 7. RESULT
  const result = results.find((r) => r.id === id && (r.published || isAdmin));
  if (!result) return notFound;
  const position = formatFourBotzPosition(result);
  const parsedRank = parsePositionRank(position);
  const displayPlacementPts =
    typeof result.teamPlacementPts === 'number'
      ? result.teamPlacementPts
      : parsedRank !== null
        ? computeFreeFirePlacementPoints(parsedRank)
        : null;
  const displayBooyahs =
    typeof result.teamBooyahs === 'number'
      ? result.teamBooyahs
      : parsedRank === 1
        ? 1
        : parsedRank !== null
          ? 0
          : null;
  const screenshots = result.screenshotUrls?.filter(Boolean) || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {backButton}
      <header className="space-y-4 border-b border-white/10 pb-6">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-zinc-400">
          <span className="text-orange-400 font-semibold uppercase">{result.matchType}</span>
          <span aria-hidden="true">·</span>
          <span>{formatISTDate(result.date)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-red-500" />
            {result.map}
          </span>
          <DemoMarker isDemo={result.isDemo} />
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold uppercase text-white leading-tight">
          {result.matchTitle}
        </h1>
      </header>

      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 p-6 rounded-xl bg-[#111114] border border-emerald-500/25">
        <div className="flex items-center gap-3 col-span-2 sm:col-span-1">
          <Trophy className="w-7 h-7 text-emerald-400 shrink-0" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">4BOTZ Position</p>
            <p className="font-mono text-2xl font-bold text-emerald-400">
              {position || 'Not set'}
            </p>
          </div>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Position Pts</p>
          <p className="font-mono text-2xl font-bold text-white mt-0.5">
            {displayPlacementPts !== null ? displayPlacementPts : '—'}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Booyahs</p>
          <p className="font-mono text-2xl font-bold text-emerald-400 mt-0.5">
            {displayBooyahs !== null ? displayBooyahs : '—'}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Kills</p>
          <p className="font-mono text-2xl font-bold text-white mt-0.5">
            {typeof result.winnerKills === 'number' ? result.winnerKills : '—'}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">MVP Player</p>
          <p className="text-xl font-semibold text-orange-400 mt-0.5 truncate">
            {result.mvpPlayer || '—'}
          </p>
        </div>
      </section>

      <FullImageGallery urls={screenshots} altPrefix={result.matchTitle} onZoom={setLightboxUrl} title="Result Screenshots" />

      {result.rankings && result.rankings.length > 0 && (
        <section className="esports-card rounded-xl overflow-hidden">
          <div className="p-5 border-b border-white/8">
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              Match Standings
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[520px]">
              <thead>
                <tr className="border-b border-white/8 text-xs text-zinc-500 font-mono uppercase">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4 text-right">Booyah</th>
                  <th className="py-3 px-4 text-right">Kills</th>
                  <th className="py-3 px-4 text-right">Position Pts</th>
                  <th className="py-3 px-4 text-right">Total Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {result.rankings.map((row) => (
                  <tr key={`${row.rank}-${row.teamName}`}>
                    <td className="py-3 px-4 font-mono text-zinc-400">{row.rank}</td>
                    <td className="py-3 px-4 font-medium text-white">{row.teamName}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400">
                      {typeof row.booyahs === 'number' ? row.booyahs : row.rank === 1 ? 1 : 0}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300">{row.kills}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300">{row.placementPts}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">{row.totalPts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result.notes && (
        <section className="esports-card rounded-xl p-6 space-y-2">
          <h2 className="font-display text-2xl font-bold uppercase text-white">Notes</h2>
          <p className="text-sm sm:text-base text-zinc-300 whitespace-pre-line leading-relaxed">
            <LinkifiedText text={result.notes} />
          </p>
        </section>
      )}

      {result.tournamentId && (
        <button
          type="button"
          onClick={() => onOpenDetail('tournament', result.tournamentId!)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/8 hover:bg-red-600 border border-white/10 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
        >
          View Linked Tournament Details
        </button>
      )}

      {lightbox}
    </div>
  );
}
