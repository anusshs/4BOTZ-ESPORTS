import { useMemo, useState } from 'react';
import { ArrowRight, Check, Clock, Copy, KeyRound, Lock, MapPin, Shield } from 'lucide-react';
import { useEsportsData } from '../context/EsportsDataContext';
import type { DetailKind } from '../types/esports';
import {
  computeCountdown,
  formatISTDate,
  formatISTTime,
  isRoomReleased,
  isRoomVisibleToPublic,
} from '../utils/esportsUtils';
import { SafeImage } from '../components/SafeImage';
import { DemoMarker, EmptyState, MatchStatusText } from '../components/UiHelpers';

interface RoomsPageProps {
  onOpenDetail: (kind: DetailKind, id: string) => void;
}

export function RoomsPage({ onOpenDetail }: RoomsPageProps) {
  const { roomDetails, loading, nowMs } = useEsportsData();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleRooms = useMemo(
    () => roomDetails.filter((room) => isRoomVisibleToPublic(room, nowMs)),
    [roomDetails, nowMs]
  );

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Fallback ignored in restricted frames
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-white/8 pb-8">
        <h1 className="font-display text-5xl font-bold uppercase tracking-wide text-white">
          Match Room Details
        </h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-2xl">
          Custom room IDs and passwords appear here strictly once published by the 4B ESPORTS administrator. Unpublished and expired room credentials remain hidden.
        </p>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-lg bg-[#111114] border border-white/10 text-xs text-zinc-400">
        <Shield className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
        <p>
          Room credentials are protected at the database rule level. Players can copy released IDs and passwords directly once countdowns reach zero.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-56 rounded-lg bg-[#111114] border border-white/8 animate-pulse" />
          ))}
        </div>
      ) : visibleRooms.length === 0 ? (
        <EmptyState
          title="No Match Room Details Released"
          description="Custom room credentials will appear automatically when the administrator publishes them before lobby opening."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleRooms.map((room) => {
            const released = isRoomReleased(room, nowMs);
            const countdown = room.releaseAtIso
              ? computeCountdown(room.releaseAtIso, nowMs)
              : null;

            return (
              <article
                key={room.id}
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button, a')) return;
                  onOpenDetail('room', room.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenDetail('room', room.id);
                  }
                }}
                className="esports-card rounded-lg overflow-hidden flex flex-col cursor-pointer hover:border-orange-500/45 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                {room.imageUrl && (
                  <SafeImage
                    src={room.imageUrl}
                    alt={`${room.matchName} room banner`}
                    className="w-full h-40 object-cover border-b border-white/8"
                  />
                )}
                <div className="p-6 flex flex-col gap-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 mb-1.5">
                      <span>{formatISTDate(room.matchDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-red-500" />
                        {room.map}
                      </span>
                      <DemoMarker isDemo={room.isDemo} />
                    </div>
                    <h2 className="font-display text-2xl font-bold uppercase text-white leading-tight">
                      {room.matchName}
                    </h2>
                  </div>
                  <MatchStatusText status={released ? room.status : 'Scheduled'} />
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-white/8 text-xs font-mono">
                  <div>
                    <span className="text-zinc-500 block mb-0.5">Room Opens</span>
                    <span className="text-zinc-200">{formatISTTime(room.roomOpenTime)}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block mb-0.5">Match Starts</span>
                    <span className="text-orange-400">{formatISTTime(room.matchStartTime)}</span>
                  </div>
                </div>

                {!released && countdown && !countdown.expired ? (
                  <div className="p-5 rounded-md bg-white/[0.03] border border-orange-500/25 text-center">
                    <div className="flex items-center justify-center gap-2 text-xs text-orange-400 font-semibold uppercase tracking-wider mb-1">
                      <Lock className="w-3.5 h-3.5" />
                      Credentials Locked Until Release
                    </div>
                    <p className="font-mono text-3xl font-semibold text-white tracking-wider mt-1">
                      {countdown.label}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3" />
                      Automatically unlocks when timer hits 00:00:00
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-md bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-500 block">
                          Room ID
                        </span>
                        <span className="font-mono text-lg font-semibold text-white truncate block">
                          {room.roomId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(room.roomId, `${room.id}-id`)}
                        aria-label={`Copy room ID for ${room.matchName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded transition-colors shrink-0 cursor-pointer"
                      >
                        {copiedKey === `${room.id}-id` ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy ID
                          </>
                        )}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-md bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[11px] uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                          <KeyRound className="w-3 h-3" />
                          Password
                        </span>
                        <span className="font-mono text-lg font-semibold text-orange-400 truncate block">
                          {room.roomPassword}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(room.roomPassword, `${room.id}-pw`)}
                        aria-label={`Copy room password for ${room.matchName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold rounded transition-colors shrink-0 cursor-pointer"
                      >
                        {copiedKey === `${room.id}-pw` ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 pt-2 border-t border-white/8">
                  View Full Room Details &amp; Image <ArrowRight className="w-3.5 h-3.5" />
                </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
