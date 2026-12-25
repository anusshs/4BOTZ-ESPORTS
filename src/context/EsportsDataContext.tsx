import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS } from '../data/demoSeedData';
import type {
  AnnouncementItem,
  FreeScrimItem,
  MatchItem,
  MediaItem,
  PaidScrimItem,
  PlayerLeaderboardEntry,
  ResultItem,
  RoomDetailItem,
  TournamentItem,
  WebsiteSettings,
} from '../types/esports';
import { useAuth } from './AuthContext';

interface EsportsDataContextValue {
  matches: MatchItem[];
  freeScrims: FreeScrimItem[];
  paidScrims: PaidScrimItem[];
  roomDetails: RoomDetailItem[];
  tournaments: TournamentItem[];
  announcements: AnnouncementItem[];
  results: ResultItem[];
  playerLeaderboard: PlayerLeaderboardEntry[];
  mediaItems: MediaItem[];
  settings: WebsiteSettings;
  hasSavedSettings: boolean;
  loading: boolean;
  dataError: string | null;
  demoItemCount: number;
  nowMs: number;
}

const EsportsDataContext = createContext<EsportsDataContextValue | null>(null);

function mapDocs<T>(docs: { id: string; data: () => Record<string, unknown> }[]): T[] {
  return docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
}

function isDemoRecord(item: { id: string; isDemo?: boolean }): boolean {
  return Boolean(item.isDemo) || item.id.startsWith('demo-');
}

function withoutDemo<T extends { id: string; isDemo?: boolean }>(items: T[]): T[] {
  return items.filter((item) => !isDemoRecord(item));
}

export function EsportsDataProvider({ children }: { children: ReactNode }) {
  const { authReady, isAdmin } = useAuth();

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [freeScrims, setFreeScrims] = useState<FreeScrimItem[]>([]);
  const [paidScrims, setPaidScrims] = useState<PaidScrimItem[]>([]);
  const [roomDetails, setRoomDetails] = useState<RoomDetailItem[]>([]);
  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [playerLeaderboard, setPlayerLeaderboard] = useState<PlayerLeaderboardEntry[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_SITE_SETTINGS);
  const [hasSavedSettings, setHasSavedSettings] = useState(false);
  const [loadedFlags, setLoadedFlags] = useState<Record<string, boolean>>({});
  const [demoCounts, setDemoCounts] = useState<Record<string, number>>({});
  const [dataError, setDataError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    setDataError(null);
    setLoadedFlags({});
    setDemoCounts({});

    const markLoaded = (key: string) =>
      setLoadedFlags((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
    const recordDemoCount = (key: string, items: { id: string; isDemo?: boolean }[]) => {
      const count = items.filter(isDemoRecord).length;
      setDemoCounts((prev) => (prev[key] === count ? prev : { ...prev, [key]: count }));
    };

    const handleErr = (collectionName: string, err: unknown) => {
      console.error(`Snapshot error on ${collectionName}:`, err);
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('Quota exceeded')) {
        setDataError('Firestore daily free-tier quota exceeded. Data will resume after midnight Pacific reset.');
      }
      markLoaded(collectionName);
    };

    const unsubs: (() => void)[] = [];

    const matchesQuery = isAdmin
      ? query(collection(db, 'matches'), limit(120))
      : query(collection(db, 'matches'), where('published', '==', true), limit(80));
    unsubs.push(
      onSnapshot(
        matchesQuery,
        (snap) => {
          const raw = mapDocs<MatchItem>(snap.docs);
          recordDemoCount('matches', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
          setMatches(list);
          markLoaded('matches');
        },
        (err) => handleErr('matches', err)
      )
    );

    const freeQuery = isAdmin
      ? query(collection(db, 'freeScrims'), limit(80))
      : query(collection(db, 'freeScrims'), where('published', '==', true), limit(60));
    unsubs.push(
      onSnapshot(
        freeQuery,
        (snap) => {
          const raw = mapDocs<FreeScrimItem>(snap.docs);
          recordDemoCount('freeScrims', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
          setFreeScrims(list);
          markLoaded('freeScrims');
        },
        (err) => handleErr('freeScrims', err)
      )
    );

    const paidQuery = isAdmin
      ? query(collection(db, 'paidScrims'), limit(80))
      : query(collection(db, 'paidScrims'), where('published', '==', true), limit(60));
    unsubs.push(
      onSnapshot(
        paidQuery,
        (snap) => {
          const raw = mapDocs<PaidScrimItem>(snap.docs);
          recordDemoCount('paidScrims', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
          setPaidScrims(list);
          markLoaded('paidScrims');
        },
        (err) => handleErr('paidScrims', err)
      )
    );

    // Strictly query ONLY published && non-archived room credentials for public users
    const roomQuery = isAdmin
      ? query(collection(db, 'roomDetails'), limit(100))
      : query(
          collection(db, 'roomDetails'),
          where('published', '==', true),
          where('archived', '==', false),
          limit(50)
        );
    unsubs.push(
      onSnapshot(
        roomQuery,
        (snap) => {
          const raw = mapDocs<RoomDetailItem>(snap.docs);
          recordDemoCount('roomDetails', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => `${a.matchDate} ${a.matchStartTime}`.localeCompare(`${b.matchDate} ${b.matchStartTime}`));
          setRoomDetails(list);
          markLoaded('roomDetails');
        },
        (err) => handleErr('roomDetails', err)
      )
    );

    const tourneyQuery = isAdmin
      ? query(collection(db, 'tournaments'), limit(80))
      : query(collection(db, 'tournaments'), where('published', '==', true), limit(60));
    unsubs.push(
      onSnapshot(
        tourneyQuery,
        (snap) => {
          const raw = mapDocs<TournamentItem>(snap.docs);
          recordDemoCount('tournaments', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => b.date.localeCompare(a.date));
          setTournaments(list);
          markLoaded('tournaments');
        },
        (err) => handleErr('tournaments', err)
      )
    );

    const annQuery = isAdmin
      ? query(collection(db, 'announcements'), limit(80))
      : query(collection(db, 'announcements'), where('published', '==', true), limit(40));
    unsubs.push(
      onSnapshot(
        annQuery,
        (snap) => {
          const raw = mapDocs<AnnouncementItem>(snap.docs);
          recordDemoCount('announcements', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
          setAnnouncements(list);
          markLoaded('announcements');
        },
        (err) => handleErr('announcements', err)
      )
    );

    const resultsQuery = isAdmin
      ? query(collection(db, 'results'), limit(100))
      : query(collection(db, 'results'), where('published', '==', true), limit(60));
    unsubs.push(
      onSnapshot(
        resultsQuery,
        (snap) => {
          const raw = mapDocs<ResultItem>(snap.docs);
          recordDemoCount('results', raw);
          const list = withoutDemo(raw);
          list.sort((a, b) => b.date.localeCompare(a.date));
          setResults(list);
          markLoaded('results');
        },
        (err) => handleErr('results', err)
      )
    );

    const playerLbQuery = isAdmin
      ? query(collection(db, 'playerLeaderboard'), limit(150))
      : query(collection(db, 'playerLeaderboard'), where('published', '==', true), limit(100));
    unsubs.push(
      onSnapshot(
        playerLbQuery,
        (snap) => {
          const raw = mapDocs<PlayerLeaderboardEntry>(snap.docs);
          recordDemoCount('playerLeaderboard', raw);
          setPlayerLeaderboard(withoutDemo(raw));
          markLoaded('playerLeaderboard');
        },
        (err) => handleErr('playerLeaderboard', err)
      )
    );

    if (isAdmin) {
      const mediaQuery = query(collection(db, 'mediaItems'), limit(120));
      unsubs.push(
        onSnapshot(
          mediaQuery,
          (snap) => {
            setMediaItems(mapDocs<MediaItem>(snap.docs));
            markLoaded('mediaItems');
          },
          (err) => handleErr('mediaItems', err)
        )
      );
    } else {
      setMediaItems([]);
    }

    unsubs.push(
      onSnapshot(
        doc(db, 'websiteSettings', 'default'),
        (snap) => {
          if (snap.exists()) {
            setHasSavedSettings(true);
            const raw = snap.data() as Partial<WebsiteSettings>;
            const logoUrl =
              !raw.logoUrl || raw.logoUrl.includes('esports_logo_mark_')
                ? DEFAULT_SITE_SETTINGS.logoUrl
                : raw.logoUrl;
            setSettings({
              ...DEFAULT_SITE_SETTINGS,
              ...raw,
              logoUrl,
              id: 'default',
            });
          } else {
            setHasSavedSettings(false);
            setSettings(DEFAULT_SITE_SETTINGS);
          }
          markLoaded('websiteSettings');
        },
        (err) => handleErr('websiteSettings', err)
      )
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, isAdmin]);

  const loading = useMemo(() => {
    const required = ['matches', 'freeScrims', 'paidScrims', 'roomDetails', 'tournaments', 'announcements', 'results', 'playerLeaderboard', 'websiteSettings'];
    return !authReady || required.some((k) => !loadedFlags[k]);
  }, [authReady, loadedFlags]);

  const demoItemCount = useMemo(
    () => Object.values(demoCounts).reduce((sum, n) => sum + n, 0),
    [demoCounts]
  );

  return (
    <EsportsDataContext.Provider
      value={{
        matches,
        freeScrims,
        paidScrims,
        roomDetails,
        tournaments,
        announcements,
        results,
        playerLeaderboard,
        mediaItems,
        settings,
        hasSavedSettings,
        loading,
        dataError,
        demoItemCount,
        nowMs,
      }}
    >
      {children}
    </EsportsDataContext.Provider>
  );
}

export function useEsportsData() {
  const ctx = useContext(EsportsDataContext);
  if (!ctx) throw new Error('useEsportsData must be used inside EsportsDataProvider');
  return ctx;
}
