export type FreeFireMap =
  | 'Bermuda'
  | 'Bermuda Remastered'
  | 'Purgatory'
  | 'Kalahari'
  | 'Alpine'
  | 'NeXTerra';

export type MatchType = 'Free Scrim' | 'Paid Scrim' | 'Tournament' | 'Custom';
export type MatchFormat = 'Solo' | 'Duo' | 'Squad';
export type MatchStatus = 'Upcoming' | 'Live' | 'Completed';
export type FreeScrimStatus = 'Open' | 'Live' | 'Full' | 'Completed' | 'Closed';
export type PaidRegistrationStatus = 'Open' | 'Full' | 'Closed';
export type RoomStatus = 'Scheduled' | 'Released' | 'Live' | 'Completed' | 'Archived';
export type TournamentStatus = 'Upcoming' | 'Ongoing' | 'Completed';
export type AnnouncementCategory = 'General' | 'Tournament' | 'Scrims' | 'Rules' | 'Urgent';
export type MediaCategory = 'Poster' | 'Screenshot' | 'Result' | 'Banner' | 'Announcement' | 'Logo';
export type LinkedEntityType = 'match' | 'tournament' | 'scrim' | 'announcement' | 'site';
export type PlayerRole = 'Rusher' | 'IGL' | 'Sniper' | 'Support' | 'All-Rounder';

export interface PointsTableRow {
  rank: number;
  teamName: string;
  matchesPlayed: number;
  booyahs: number;
  placementPts: number;
  killPts: number;
  totalPts: number;
}

export interface RankingRow {
  rank: number;
  teamName: string;
  kills: number;
  placementPts: number;
  booyahs?: number;
  totalPts: number;
}

export interface TimestampLike {
  toDate?: () => Date;
  seconds?: number;
}

export interface MatchItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD (IST)
  time: string; // HH:mm (IST)
  map: string; // Single or comma-separated FreeFireMap names
  matchNumber: string;
  matchType: MatchType;
  format: MatchFormat;
  status: MatchStatus;
  published: boolean;
  isDemo: boolean;
  resultSummary?: string;
  winnerTeam?: string;
  imageUrls?: string[];
  tournamentId?: string;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface FreeScrimItem {
  id: string;
  title: string;
  date: string;
  time: string;
  slots: number;
  map: string; // Single or comma-separated FreeFireMap names
  format: MatchFormat;
  registrationInstructions: string;
  registrationLink?: string;
  status: FreeScrimStatus;
  published: boolean;
  isDemo: boolean;
  imageUrls?: string[];
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface PaidScrimItem {
  id: string;
  title: string;
  date: string;
  time: string;
  entryFee: string;
  prizePool: string;
  prizeDistribution?: string;
  slots: number;
  map: string; // Single or comma-separated FreeFireMap names
  format: MatchFormat;
  paymentInstructions: string;
  registrationLink?: string;
  registrationStatus: PaidRegistrationStatus;
  published: boolean;
  isDemo: boolean;
  imageUrls?: string[];
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface RoomDetailItem {
  id: string;
  matchName: string;
  matchId?: string;
  matchDate: string;
  roomOpenTime: string;
  matchStartTime: string;
  releaseAtIso?: string;
  expiresAtIso?: string;
  roomId: string;
  roomPassword: string;
  map: string; // Single or comma-separated FreeFireMap names
  imageUrl?: string;
  status: RoomStatus;
  published: boolean;
  archived: boolean;
  autoArchive: boolean;
  isDemo: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface TournamentItem {
  id: string;
  name: string;
  date: string;
  endDate?: string;
  registrationDeadline?: string;
  entryFee: string;
  prizePool: string;
  format: string;
  status: TournamentStatus;
  rules: string;
  eligibility: string;
  registrationLink?: string;
  scheduleNotes?: string;
  winnerTeam?: string;
  runnerUpTeam?: string;
  posterUrl?: string;
  galleryUrls?: string[];
  pointsTable?: PointsTableRow[];
  published: boolean;
  isDemo: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  pinned: boolean;
  publishAt?: string;
  imageUrl?: string;
  published: boolean;
  isDemo: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface ResultItem {
  id: string;
  matchTitle: string;
  matchId?: string;
  tournamentId?: string;
  date: string;
  map: string; // Single or comma-separated FreeFireMap names
  matchType: MatchType;
  winnerTeam?: string;
  teamPosition?: string;
  teamPlacementPts?: number;
  teamBooyahs?: number;
  winnerKills?: number;
  mvpPlayer?: string;
  notes?: string;
  rankings?: RankingRow[];
  screenshotUrls?: string[];
  published: boolean;
  isDemo: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface MediaItem {
  id: string;
  title: string;
  description?: string;
  url: string;
  storagePath: string;
  category: MediaCategory;
  linkedEntityType: LinkedEntityType;
  linkedEntityId?: string;
  contentType: string;
  sizeBytes: number;
  published: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
}

export interface PlayerLeaderboardEntry {
  id: string;
  playerName: string;
  inGameUid?: string;
  teamName?: string;
  role?: PlayerRole;
  matchesPlayed: number;
  kills: number;
  booyahs: number;
  mvpCount: number;
  points: number;
  avatarUrl?: string;
  published: boolean;
  isDemo: boolean;
  ownerId: string;
  createdAt?: TimestampLike | string;
  updatedAt?: TimestampLike | string;
}

export interface WebsiteSettings {
  id: string;
  brandName: string;
  tagline: string;
  logoUrl?: string;
  bannerUrl?: string;
  liveStatusText?: string;
  contactEmail?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  discordUrl?: string;
  twitterUrl?: string;
  footerNotice?: string;
  updatedAt?: TimestampLike | string;
}

export type PublicPage =
  | 'home'
  | 'scrims'
  | 'rooms'
  | 'tournaments'
  | 'results'
  | 'admin';

export type DetailKind =
  | 'match'
  | 'free-scrim'
  | 'paid-scrim'
  | 'room'
  | 'tournament'
  | 'announcement'
  | 'result';

export const ADMIN_EMAIL = 'anusshs5@gmail.com';

export const FREE_FIRE_MAPS: FreeFireMap[] = [
  'Bermuda',
  'Bermuda Remastered',
  'Purgatory',
  'Kalahari',
  'Alpine',
  'NeXTerra',
];

export const MATCH_TYPES: MatchType[] = ['Free Scrim', 'Paid Scrim', 'Tournament', 'Custom'];
export const MATCH_FORMATS: MatchFormat[] = ['Solo', 'Duo', 'Squad'];
export const MATCH_STATUSES: MatchStatus[] = ['Upcoming', 'Live', 'Completed'];
export const TOURNAMENT_STATUSES: TournamentStatus[] = ['Upcoming', 'Ongoing', 'Completed'];
export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'General',
  'Tournament',
  'Scrims',
  'Rules',
  'Urgent',
];
export const MEDIA_CATEGORIES: MediaCategory[] = [
  'Poster',
  'Screenshot',
  'Result',
  'Banner',
  'Announcement',
  'Logo',
];
export const LINKED_ENTITY_TYPES: LinkedEntityType[] = [
  'match',
  'tournament',
  'scrim',
  'announcement',
  'site',
];
export const PLAYER_ROLES: PlayerRole[] = [
  'Rusher',
  'IGL',
  'Sniper',
  'Support',
  'All-Rounder',
];
