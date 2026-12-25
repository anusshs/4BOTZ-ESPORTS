import { sanitizeExternalUrl } from './esportsUtils';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  timePattern: /^\d{2}:\d{2}$/,
  matchTitleMax: 120,
  matchNumberMax: 20,
  scrimSlotsMin: 1,
  scrimSlotsMax: 200,
  entryFeeMax: 60,
  prizePoolMax: 80,
  roomCodeMax: 64,
  tournamentNameMax: 140,
  rulesMax: 4000,
  eligibilityMax: 1500,
  announcementTitleMax: 140,
  announcementBodyMax: 2500,
  urlMax: 1000,
  maxImageBytes: 5 * 1024 * 1024,
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
} as const;

export function validateMatchInput(input: {
  title: string;
  date: string;
  time: string;
  matchNumber: string;
}): string | null {
  if (input.title.trim().length < 2 || input.title.trim().length > BLUEPRINT_LIMITS.matchTitleMax) {
    return `Match title must be between 2 and ${BLUEPRINT_LIMITS.matchTitleMax} characters.`;
  }
  if (!BLUEPRINT_LIMITS.datePattern.test(input.date)) {
    return 'Match date must use YYYY-MM-DD format.';
  }
  if (!BLUEPRINT_LIMITS.timePattern.test(input.time)) {
    return 'Match time must use HH:mm (24-hour IST) format.';
  }
  if (
    input.matchNumber.trim().length < 1 ||
    input.matchNumber.trim().length > BLUEPRINT_LIMITS.matchNumberMax
  ) {
    return `Match number must be 1-${BLUEPRINT_LIMITS.matchNumberMax} characters.`;
  }
  return null;
}

export function validateRoomInput(input: {
  matchName: string;
  matchDate: string;
  roomOpenTime: string;
  matchStartTime: string;
  roomId: string;
  roomPassword: string;
}): string | null {
  if (input.matchName.trim().length < 2 || input.matchName.trim().length > 120) {
    return 'Match name must be between 2 and 120 characters.';
  }
  if (!BLUEPRINT_LIMITS.datePattern.test(input.matchDate)) {
    return 'Match date must use YYYY-MM-DD format.';
  }
  if (!BLUEPRINT_LIMITS.timePattern.test(input.roomOpenTime)) {
    return 'Room opening time must use HH:mm format.';
  }
  if (!BLUEPRINT_LIMITS.timePattern.test(input.matchStartTime)) {
    return 'Match start time must use HH:mm format.';
  }
  if (input.roomId.trim().length < 1 || input.roomId.trim().length > BLUEPRINT_LIMITS.roomCodeMax) {
    return `Room ID must be 1-${BLUEPRINT_LIMITS.roomCodeMax} characters.`;
  }
  if (
    input.roomPassword.trim().length < 1 ||
    input.roomPassword.trim().length > BLUEPRINT_LIMITS.roomCodeMax
  ) {
    return `Room password must be 1-${BLUEPRINT_LIMITS.roomCodeMax} characters.`;
  }
  return null;
}

export function validateScrimInput(input: {
  title: string;
  date: string;
  time: string;
  slots: number;
  registrationLink?: string;
}): string | null {
  if (input.title.trim().length < 2 || input.title.trim().length > 120) {
    return 'Scrim title must be between 2 and 120 characters.';
  }
  if (!BLUEPRINT_LIMITS.datePattern.test(input.date)) {
    return 'Date must use YYYY-MM-DD format.';
  }
  if (!BLUEPRINT_LIMITS.timePattern.test(input.time)) {
    return 'Time must use HH:mm format.';
  }
  if (
    !Number.isFinite(input.slots) ||
    input.slots < BLUEPRINT_LIMITS.scrimSlotsMin ||
    input.slots > BLUEPRINT_LIMITS.scrimSlotsMax
  ) {
    return `Slots must be between ${BLUEPRINT_LIMITS.scrimSlotsMin} and ${BLUEPRINT_LIMITS.scrimSlotsMax}.`;
  }
  if (input.registrationLink && input.registrationLink.trim() && !sanitizeExternalUrl(input.registrationLink)) {
    return 'Registration link must start with https:// or http://.';
  }
  return null;
}

export function validateTournamentInput(input: {
  name: string;
  date: string;
  entryFee: string;
  prizePool: string;
  format: string;
  registrationLink?: string;
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > BLUEPRINT_LIMITS.tournamentNameMax) {
    return `Tournament name must be between 2 and ${BLUEPRINT_LIMITS.tournamentNameMax} characters.`;
  }
  if (!BLUEPRINT_LIMITS.datePattern.test(input.date)) {
    return 'Tournament date must use YYYY-MM-DD format.';
  }
  if (!input.entryFee.trim() || input.entryFee.trim().length > BLUEPRINT_LIMITS.entryFeeMax) {
    return 'Entry fee is required (max 60 characters).';
  }
  if (!input.prizePool.trim() || input.prizePool.trim().length > BLUEPRINT_LIMITS.prizePoolMax) {
    return 'Prize pool is required (max 80 characters).';
  }
  if (input.format.trim().length < 2 || input.format.trim().length > 80) {
    return 'Tournament format must be 2-80 characters.';
  }
  if (input.registrationLink && input.registrationLink.trim() && !sanitizeExternalUrl(input.registrationLink)) {
    return 'Registration link must start with https:// or http://.';
  }
  return null;
}

export function validateImageFile(file: { type: string; size: number; name: string }): string | null {
  const lowerName = file.name.toLowerCase();
  const validExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp');
  if (!BLUEPRINT_LIMITS.allowedImageTypes.includes(file.type as never) && !validExt) {
    return 'Only JPG, JPEG, PNG, and WEBP image files are supported.';
  }
  if (file.size <= 0 || file.size > BLUEPRINT_LIMITS.maxImageBytes) {
    return 'Image size must be under 5 MB.';
  }
  return null;
}

export function validatePlayerLeaderboardInput(input: {
  playerName: string;
  inGameUid?: string;
  teamName?: string;
  matchesPlayed: number;
  kills: number;
  booyahs: number;
  mvpCount: number;
  points: number;
}): string | null {
  if (input.playerName.trim().length < 2 || input.playerName.trim().length > 60) {
    return 'Player name must be between 2 and 60 characters.';
  }
  if (input.inGameUid && input.inGameUid.trim().length > 32) {
    return 'In-game UID must be 32 characters or fewer.';
  }
  if (input.teamName && input.teamName.trim().length > 80) {
    return 'Team name must be 80 characters or fewer.';
  }
  if (!Number.isFinite(input.matchesPlayed) || input.matchesPlayed < 0 || input.matchesPlayed > 1000) {
    return 'Matches played must be between 0 and 1000.';
  }
  if (!Number.isFinite(input.kills) || input.kills < 0 || input.kills > 5000) {
    return 'Kills must be between 0 and 5000.';
  }
  if (!Number.isFinite(input.booyahs) || input.booyahs < 0 || input.booyahs > 500) {
    return 'Booyahs must be between 0 and 500.';
  }
  if (!Number.isFinite(input.mvpCount) || input.mvpCount < 0 || input.mvpCount > 500) {
    return 'MVP count must be between 0 and 500.';
  }
  if (!Number.isFinite(input.points) || input.points < 0 || input.points > 50000) {
    return 'Points must be between 0 and 50000.';
  }
  return null;
}
