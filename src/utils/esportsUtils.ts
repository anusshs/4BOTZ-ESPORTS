import {
  ADMIN_EMAIL,
  FREE_FIRE_MAPS,
  type DetailKind,
  type FreeFireMap,
  type MatchItem,
  type PlayerLeaderboardEntry,
  type PointsTableRow,
  type ResultItem,
  type RoomDetailItem,
} from '../types/esports';

export const IST_TIMEZONE = 'Asia/Kolkata';

export function isAuthorizedAdminEmail(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (!email || emailVerified !== true) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function getTodayIST(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

export function getCurrentISTTimeLabel(now: Date = new Date()): string {
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now) + ' IST'
  );
}

export function parseISTDateTime(dateStr: string, timeStr: string): Date {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : '1970-01-01';
  const safeTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '00:00';
  return new Date(`${safeDate}T${safeTime}:00+05:30`);
}

export function formatISTDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const date = new Date(`${dateStr}T00:00:00+05:30`);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatISTShortDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const date = new Date(`${dateStr}T00:00:00+05:30`);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatISTTime(timeStr: string): string {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) return timeStr;
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period} IST`;
}

export interface CountdownState {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
}

export function computeCountdown(targetIso: string, nowMs: number = Date.now()): CountdownState {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs) || targetMs <= nowMs) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, label: '00:00:00' };
  }
  const diffSec = Math.floor((targetMs - nowMs) / 1000);
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const label =
    days > 0
      ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  return { expired: false, days, hours, minutes, seconds, label };
}

export function isRoomExpired(room: RoomDetailItem, nowMs: number = Date.now()): boolean {
  if (room.archived) return true;
  if (!room.autoArchive || !room.expiresAtIso) return false;
  const expiryMs = Date.parse(room.expiresAtIso);
  return !Number.isNaN(expiryMs) && expiryMs <= nowMs;
}

export function isRoomVisibleToPublic(room: RoomDetailItem, nowMs: number = Date.now()): boolean {
  return room.published === true && !room.archived && !isRoomExpired(room, nowMs);
}

export function isRoomReleased(room: RoomDetailItem, nowMs: number = Date.now()): boolean {
  if (!room.releaseAtIso) return true;
  const releaseMs = Date.parse(room.releaseAtIso);
  if (Number.isNaN(releaseMs)) return true;
  return nowMs >= releaseMs;
}

export function parsePositionRank(position?: string | null): number | null {
  if (!position) return null;
  const match = position.match(/\d+/);
  if (!match) return null;
  const num = Number(match[0]);
  if (!Number.isInteger(num) || num < 1 || num > 24) return null;
  return num;
}

export function formatFourBotzPosition(
  result: Pick<ResultItem, 'teamPosition' | 'rankings'>
): string | null {
  const direct = result.teamPosition?.trim();
  if (direct) return direct;
  const fromRankings = result.rankings?.find((row) =>
    /4\s*b(otz)?/i.test(row.teamName)
  );
  if (fromRankings) return `#${fromRankings.rank}`;
  return null;
}

export function buildLeaderboardFromResults(results: ResultItem[]): PointsTableRow[] {
  const map = new Map<string, PointsTableRow>();
  for (const res of results) {
    const parsedRank = parsePositionRank(res.teamPosition);
    const useFourBotzFallback =
      parsedRank !== null ||
      typeof res.teamPlacementPts === 'number' ||
      typeof res.teamBooyahs === 'number' ||
      (!res.winnerTeam && typeof res.winnerKills === 'number' && res.winnerKills > 0);
    const fallbackPlacement =
      typeof res.teamPlacementPts === 'number'
        ? res.teamPlacementPts
        : parsedRank !== null
          ? computeFreeFirePlacementPoints(parsedRank)
          : 0;
    const fallbackBooyahs =
      typeof res.teamBooyahs === 'number'
        ? res.teamBooyahs
        : parsedRank === 1
          ? 1
          : 0;
    const fallbackKills = res.winnerKills ?? 0;

    const rows = res.rankings && res.rankings.length > 0
      ? res.rankings
      : useFourBotzFallback
        ? [{
            rank: parsedRank ?? (fallbackBooyahs > 0 ? 1 : 0),
            teamName: '4BOTZ ESPORTS',
            kills: fallbackKills,
            placementPts: fallbackPlacement,
            booyahs: fallbackBooyahs,
            totalPts: fallbackPlacement + fallbackKills,
          }]
        : res.winnerTeam
          ? [{
              rank: 1,
              teamName: res.winnerTeam,
              kills: fallbackKills,
              placementPts: 12,
              booyahs: 1,
              totalPts: 12 + fallbackKills,
            }]
          : [];
    for (const row of rows) {
      const key = row.teamName.trim().toLowerCase();
      if (!key) continue;
      const existing = map.get(key) ?? {
        rank: 0,
        teamName: row.teamName.trim(),
        matchesPlayed: 0,
        booyahs: 0,
        placementPts: 0,
        killPts: 0,
        totalPts: 0,
      };
      existing.matchesPlayed += 1;
      existing.booyahs +=
        typeof row.booyahs === 'number'
          ? row.booyahs
          : row.rank === 1
            ? 1
            : 0;
      existing.placementPts += row.placementPts;
      existing.killPts += row.kills;
      existing.totalPts += row.totalPts;
      map.set(key, existing);
    }
  }
  const sorted = Array.from(map.values()).sort((a, b) => {
    if (b.totalPts !== a.totalPts) return b.totalPts - a.totalPts;
    if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
    return b.killPts - a.killPts;
  });
  return sorted.map((row, idx) => ({ ...row, rank: idx + 1 }));
}

export interface RankedPlayerRow extends PlayerLeaderboardEntry {
  rank: number;
}

export function sortPlayerLeaderboard(players: PlayerLeaderboardEntry[]): RankedPlayerRow[] {
  return [...players]
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.kills !== a.kills) return b.kills - a.kills;
      if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
      if (b.mvpCount !== a.mvpCount) return b.mvpCount - a.mvpCount;
      return a.playerName.localeCompare(b.playerName);
    })
    .map((p, idx) => ({ ...p, rank: idx + 1 }));
}

export const FIRESTORE_IMAGE_PREFIX = 'fs-img://';
const FIRESTORE_IMAGE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function extractFirestoreImageId(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith(FIRESTORE_IMAGE_PREFIX)) return null;
  const id = trimmed.slice(FIRESTORE_IMAGE_PREFIX.length);
  return FIRESTORE_IMAGE_ID_PATTERN.test(id) ? id : null;
}

export function sanitizeExternalUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return trimmed;
  if (extractFirestoreImageId(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildWhatsappHref(phone?: string, message?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function getWeekDateRange(baseDateStr: string): string[] {
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(baseDateStr) ? baseDateStr : getTodayIST();
  const base = new Date(`${safeDate}T00:00:00Z`);
  const day = base.getUTCDay(); // 0=Sun..6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setUTCDate(base.getUTCDate() + diffToMonday);
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function groupMatchesByDate(matches: MatchItem[]): Record<string, MatchItem[]> {
  const grouped: Record<string, MatchItem[]> = {};
  for (const m of matches) {
    if (!grouped[m.date]) grouped[m.date] = [];
    grouped[m.date].push(m);
  }
  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => a.time.localeCompare(b.time));
  }
  return grouped;
}

export function generateDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}-${Date.now().toString(36)}-${rand}`;
}

export function computeFreeFirePlacementPoints(rank: number): number {
  const table: Record<number, number> = {
    1: 12,
    2: 9,
    3: 8,
    4: 7,
    5: 6,
    6: 5,
    7: 4,
    8: 3,
    9: 2,
    10: 1,
  };
  return table[rank] ?? 0;
}

export function addDaysIST(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function parseMaps(mapValue?: string | null): FreeFireMap[] {
  if (!mapValue) return [];
  const validLookup = new Map<string, FreeFireMap>(
    FREE_FIRE_MAPS.map((m) => [m.toLowerCase(), m])
  );
  const found = new Set<FreeFireMap>();
  for (const part of mapValue.split(',')) {
    const match = validLookup.get(part.trim().toLowerCase());
    if (match) found.add(match);
  }
  return FREE_FIRE_MAPS.filter((m) => found.has(m));
}

export function formatMapsList(maps: FreeFireMap[]): string {
  const unique = new Set<FreeFireMap>(maps);
  return FREE_FIRE_MAPS.filter((m) => unique.has(m)).join(', ');
}

export function toggleMapSelection(currentValue: string, mapToToggle: FreeFireMap): string {
  const current = parseMaps(currentValue);
  const exists = current.includes(mapToToggle);
  if (exists) {
    // Keep at least one map selected
    if (current.length <= 1) return formatMapsList(current);
    return formatMapsList(current.filter((m) => m !== mapToToggle));
  }
  return formatMapsList([...current, mapToToggle]);
}

export function matchesMapFilter(mapValue: string | undefined | null, filter: string): boolean {
  if (!filter || filter === 'All') return true;
  return parseMaps(mapValue).some((m) => m === filter);
}

export type TextLinkSegment =
  | { type: 'text'; value: string }
  | { type: 'link'; label: string; href: string };

function sanitizeHttpOnlyUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Parses instruction text into safe plain-text and clickable-link segments.
 * Supports:
 *  - Markdown links: [link](https://example.com) or [Join Group](https://...)
 *  - Word shorthand: "link: https://example.com" / "link - https://..." / "link https://..." -> clickable "link"
 *  - Raw URLs: https://example.com, http://example.com, www.example.com
 */
export function parseTextWithLinks(text: string): TextLinkSegment[] {
  if (!text) return [];
  const pattern =
    /\[([^\]]+)\]\(([^)\s]+)\)|\b(link)\s*(?::|-|–|—)?\s+((?:https?:\/\/|www\.)[^\s<]+)|((?:https?:\/\/|www\.)[^\s<]+)/gi;
  const segments: TextLinkSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const splitTrailingPunct = (rawUrl: string): { url: string; trailing: string } => {
    let url = rawUrl;
    let trailing = '';
    while (url.length > 0 && /[.,;:!?)]$/.test(url)) {
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }
    return { url, trailing };
  };

  const pushText = (value: string) => {
    if (!value) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === 'text') {
      prev.value += value;
    } else {
      segments.push({ type: 'text', value });
    }
  };

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushText(text.slice(lastIndex, match.index));
    }

    if (match[1] !== undefined && match[2] !== undefined) {
      // Markdown [label](url)
      const href = sanitizeHttpOnlyUrl(match[2]);
      if (href) {
        segments.push({ type: 'link', label: match[1].trim() || href, href });
      } else {
        pushText(match[0]);
      }
    } else if (match[3] !== undefined && match[4] !== undefined) {
      // Shorthand "link: https://..." -> clickable "link"
      const { url, trailing } = splitTrailingPunct(match[4]);
      const href = sanitizeHttpOnlyUrl(url);
      if (href) {
        segments.push({ type: 'link', label: match[3], href });
        if (trailing) pushText(trailing);
      } else {
        pushText(match[0]);
      }
    } else if (match[5] !== undefined) {
      // Standalone URL
      const { url, trailing } = splitTrailingPunct(match[5]);
      const href = sanitizeHttpOnlyUrl(url);
      if (href) {
        segments.push({ type: 'link', label: url, href });
        if (trailing) pushText(trailing);
      } else {
        pushText(match[0]);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    pushText(text.slice(lastIndex));
  }
  return segments;
}

const VALID_DETAIL_KINDS: readonly DetailKind[] = [
  'match',
  'free-scrim',
  'paid-scrim',
  'room',
  'tournament',
  'announcement',
  'result',
];

export function buildDetailHash(kind: DetailKind, id: string): string {
  return `#detail/${kind}/${encodeURIComponent(id)}`;
}

export function parseDetailHash(hash: string): { kind: DetailKind; id: string } | null {
  const cleaned = hash.replace(/^#\/?/, '').split('?')[0];
  const parts = cleaned.split('/');
  if (parts.length !== 3 || parts[0].toLowerCase() !== 'detail') return null;
  const kind = parts[1].toLowerCase() as DetailKind;
  if (!VALID_DETAIL_KINDS.includes(kind)) return null;
  try {
    const id = decodeURIComponent(parts[2]).trim();
    if (!id || id.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;
    return { kind, id };
  } catch {
    return null;
  }
}
