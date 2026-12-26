import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDetailHash,
  buildLeaderboardFromResults,
  buildWhatsappHref,
  computeCountdown,
  computeFreeFirePlacementPoints,
  extractFirestoreImageId,
  formatFourBotzPosition,
  formatISTTime,
  formatMapsList,
  getTodayIST,
  getWeekDateRange,
  isAuthorizedAdminEmail,
  isRoomVisibleToPublic,
  matchesMapFilter,
  parseDetailHash,
  parseMaps,
  parsePositionRank,
  parseTextWithLinks,
  sanitizeExternalUrl,
  sortPlayerLeaderboard,
  toggleMapSelection,
} from './esportsUtils';
import {
  validateImageFile,
  validateMatchInput,
  validatePlayerLeaderboardInput,
  validateRoomInput,
  validateScrimInput,
  validateTournamentInput,
} from './validation';
import type { PlayerLeaderboardEntry, ResultItem, RoomDetailItem } from '../types/esports';

test('single-admin email verification requires verified exact match', () => {
  assert.equal(isAuthorizedAdminEmail('anusshs5@gmail.com', true), true);
  assert.equal(isAuthorizedAdminEmail('ANUSSH5@gmail.com', true), false);
  assert.equal(isAuthorizedAdminEmail('anusshs5@gmail.com', false), false);
  assert.equal(isAuthorizedAdminEmail('attacker@example.com', true), false);
  assert.equal(isAuthorizedAdminEmail(null, true), false);
});

test('IST date and time formatting behave deterministically', () => {
  const sampleUtc = new Date('2026-12-19T20:00:00Z'); // 2026-12-20 01:30 IST
  assert.equal(getTodayIST(sampleUtc), '2026-12-20');
  assert.equal(formatISTTime('21:30'), '09:30 PM IST');
  assert.equal(formatISTTime('00:05'), '12:05 AM IST');
});

test('countdown handles future and expired targets', () => {
  const now = Date.parse('2026-12-20T12:00:00Z');
  const future = '2026-12-20T13:05:10Z';
  const state = computeCountdown(future, now);
  assert.equal(state.expired, false);
  assert.equal(state.hours, 1);
  assert.equal(state.minutes, 5);
  assert.equal(state.seconds, 10);
  assert.equal(state.label, '01:05:10');

  const past = computeCountdown('2026-12-20T11:00:00Z', now);
  assert.equal(past.expired, true);
  assert.equal(past.label, '00:00:00');
});

test('room public visibility hides unpublished, archived, and auto-expired rooms', () => {
  const now = Date.parse('2026-12-20T15:00:00Z');
  const base: RoomDetailItem = {
    id: 'room-1',
    matchName: 'Match 1',
    matchDate: '2026-12-20',
    roomOpenTime: '20:00',
    matchStartTime: '20:15',
    roomId: '123456',
    roomPassword: '4B',
    map: 'Bermuda',
    status: 'Released',
    published: true,
    archived: false,
    autoArchive: true,
    expiresAtIso: '2026-12-20T16:00:00Z',
    isDemo: false,
    ownerId: 'admin',
  };
  assert.equal(isRoomVisibleToPublic(base, now), true);
  assert.equal(isRoomVisibleToPublic({ ...base, published: false }, now), false);
  assert.equal(isRoomVisibleToPublic({ ...base, archived: true }, now), false);
  assert.equal(
    isRoomVisibleToPublic({ ...base, expiresAtIso: '2026-12-20T14:59:59Z' }, now),
    false
  );
});

test('leaderboard aggregates total points, booyahs, and kills accurately', () => {
  const results: ResultItem[] = [
    {
      id: 'r1',
      matchTitle: 'Lobby 1',
      date: '2026-12-20',
      map: 'Bermuda',
      matchType: 'Paid Scrim',
      winnerTeam: 'Team Alpha',
      published: true,
      isDemo: true,
      ownerId: 'admin',
      rankings: [
        { rank: 1, teamName: 'Team Alpha', kills: 10, placementPts: 12, totalPts: 22 },
        { rank: 2, teamName: 'Team Blaze', kills: 8, placementPts: 9, totalPts: 17 },
      ],
    },
    {
      id: 'r2',
      matchTitle: 'Lobby 2',
      date: '2026-12-20',
      map: 'Purgatory',
      matchType: 'Paid Scrim',
      winnerTeam: 'Team Blaze',
      published: true,
      isDemo: true,
      ownerId: 'admin',
      rankings: [
        { rank: 1, teamName: 'Team Blaze', kills: 12, placementPts: 12, totalPts: 24 },
        { rank: 3, teamName: 'Team Alpha', kills: 4, placementPts: 8, totalPts: 12 },
      ],
    },
  ];
  const board = buildLeaderboardFromResults(results);
  assert.equal(board[0].teamName, 'Team Blaze');
  assert.equal(board[0].totalPts, 41);
  assert.equal(board[0].booyahs, 1);
  assert.equal(board[1].teamName, 'Team Alpha');
  assert.equal(board[1].totalPts, 34);
  assert.equal(computeFreeFirePlacementPoints(1), 12);
  assert.equal(computeFreeFirePlacementPoints(12), 0);
});

test('URL sanitizer blocks unsafe schemes and allows https/local assets', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html;base64,abc'), null);
  assert.equal(sanitizeExternalUrl('https://4besports.example/register'), 'https://4besports.example/register');
  assert.equal(sanitizeExternalUrl('/src/assets/images/test.jpg'), '/src/assets/images/test.jpg');
  assert.equal(
    sanitizeExternalUrl('/assets/aistudio/logo_4_botz_8cf906af.jpeg'),
    '/assets/aistudio/logo_4_botz_8cf906af.jpeg'
  );
  assert.equal(sanitizeExternalUrl('fs-img://img-abc123-xyz'), 'fs-img://img-abc123-xyz');
  assert.equal(sanitizeExternalUrl('fs-img://../evil'), null);
  assert.equal(extractFirestoreImageId('fs-img://img-abc123-xyz'), 'img-abc123-xyz');
  assert.equal(extractFirestoreImageId('https://example.com/a.png'), null);
  assert.equal(buildWhatsappHref('+91 98765 43210', 'Hi'), 'https://wa.me/919876543210?text=Hi');
});

test('week date range returns 7 days starting Monday', () => {
  const week = getWeekDateRange('2026-12-20'); // Sunday
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-14');
  assert.equal(week[6], '2026-12-20');
});

test('form validators enforce blueprint boundaries', () => {
  assert.ok(validateMatchInput({ title: 'A', date: '2026-12-20', time: '20:00', matchNumber: '1' }));
  assert.equal(validateMatchInput({ title: 'Night Scrim', date: '2026-12-20', time: '20:00', matchNumber: 'M1' }), null);
  assert.ok(validateRoomInput({ matchName: 'M1', matchDate: '20-12-2026', roomOpenTime: '19:45', matchStartTime: '20:00', roomId: '1', roomPassword: '2' }));
  assert.ok(validateScrimInput({ title: 'Free', date: '2026-12-20', time: '18:00', slots: 0 }));
  assert.ok(validateTournamentInput({ name: 'Cup', date: '2026-12-20', entryFee: '₹100', prizePool: '₹5,000', format: 'Squad', registrationLink: 'javascript:void(0)' }));
  assert.ok(validateImageFile({ type: 'image/svg+xml', size: 1000, name: 'x.svg' }));
  assert.ok(validateImageFile({ type: 'image/png', size: 6 * 1024 * 1024, name: 'big.png' }));
  assert.equal(validateImageFile({ type: 'image/webp', size: 1024, name: 'ok.webp' }), null);
  assert.ok(validatePlayerLeaderboardInput({ playerName: 'A', matchesPlayed: 1, kills: 1, booyahs: 0, mvpCount: 0, points: 10 }));
  assert.equal(validatePlayerLeaderboardInput({ playerName: '4B_Striker', matchesPlayed: 5, kills: 20, booyahs: 2, mvpCount: 1, points: 88 }), null);
});

test('player leaderboard sorts by points, kills, booyahs, and mvps', () => {
  const sample: PlayerLeaderboardEntry[] = [
    { id: 'p1', playerName: 'Bravo', matchesPlayed: 5, kills: 10, booyahs: 1, mvpCount: 0, points: 80, published: true, isDemo: false, ownerId: 'admin' },
    { id: 'p2', playerName: 'Alpha', matchesPlayed: 5, kills: 15, booyahs: 1, mvpCount: 1, points: 80, published: true, isDemo: false, ownerId: 'admin' },
    { id: 'p3', playerName: 'Crown', matchesPlayed: 6, kills: 25, booyahs: 3, mvpCount: 2, points: 120, published: true, isDemo: false, ownerId: 'admin' },
  ];
  const ranked = sortPlayerLeaderboard(sample);
  assert.equal(ranked[0].playerName, 'Crown');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].playerName, 'Alpha');
  assert.equal(ranked[1].rank, 2);
  assert.equal(ranked[2].playerName, 'Bravo');
  assert.equal(ranked[2].rank, 3);
});

test('multi-map helpers parse, toggle, format canonically, and filter results', () => {
  assert.deepEqual(parseMaps('Purgatory, Bermuda, Bermuda, InvalidMap'), ['Bermuda', 'Purgatory']);
  assert.equal(formatMapsList(['NeXTerra', 'Bermuda', 'Alpine']), 'Bermuda, Alpine, NeXTerra');
  assert.equal(toggleMapSelection('Bermuda', 'Purgatory'), 'Bermuda, Purgatory');
  assert.equal(toggleMapSelection('Bermuda, Purgatory', 'Bermuda'), 'Purgatory');
  assert.equal(toggleMapSelection('Bermuda', 'Bermuda'), 'Bermuda');
  assert.equal(toggleMapSelection('Bermuda', 'Bermuda Remastered'), 'Bermuda, Bermuda Remastered');
  assert.equal(matchesMapFilter('Bermuda, Purgatory', 'Purgatory'), true);
  assert.equal(matchesMapFilter('Bermuda, Purgatory', 'Kalahari'), false);
  assert.equal(matchesMapFilter('Bermuda, Purgatory', 'All'), true);
  // Ensure formatted string matches Firestore rules regex for every map combo
  const allMaps = formatMapsList(['Bermuda', 'Bermuda Remastered', 'Purgatory', 'Kalahari', 'Alpine', 'NeXTerra']);
  const ruleRegex = /^(Bermuda Remastered|Bermuda|Purgatory|Kalahari|Alpine|NeXTerra)(, (Bermuda Remastered|Bermuda|Purgatory|Kalahari|Alpine|NeXTerra)){0,5}$/;
  assert.equal(ruleRegex.test(allMaps), true);
  assert.equal(ruleRegex.test('Bermuda Remastered, Bermuda'), true);
  assert.equal(ruleRegex.test('Bermuda, EvilMap'), false);
});

test('parseTextWithLinks converts link shorthand, markdown, and URLs safely', () => {
  // Shorthand "link: https://..."
  const shorthand = parseTextWithLinks('Join via link: https://chat.whatsapp.com/abc123.');
  assert.deepEqual(shorthand, [
    { type: 'text', value: 'Join via ' },
    { type: 'link', label: 'link', href: 'https://chat.whatsapp.com/abc123' },
    { type: 'text', value: '.' },
  ]);

  // Markdown [link](https://...)
  const md = parseTextWithLinks('Tap [link](https://forms.gle/xyz) to apply');
  assert.deepEqual(md, [
    { type: 'text', value: 'Tap ' },
    { type: 'link', label: 'link', href: 'https://forms.gle/xyz' },
    { type: 'text', value: ' to apply' },
  ]);

  // Raw URL
  const raw = parseTextWithLinks('Open www.example.com/scrims now');
  assert.deepEqual(raw, [
    { type: 'text', value: 'Open ' },
    { type: 'link', label: 'www.example.com/scrims', href: 'https://www.example.com/scrims' },
    { type: 'text', value: ' now' },
  ]);

  // Unsafe javascript: scheme rejected
  const unsafe = parseTextWithLinks('Click [link](javascript:alert(1))');
  assert.deepEqual(unsafe, [
    { type: 'text', value: 'Click [link](javascript:alert(1))' },
  ]);
});

test('4BOTZ ESPORTS position helpers handle direct position, rankings fallback, and leaderboard aggregation', () => {
  assert.equal(parsePositionRank('#1'), 1);
  assert.equal(parsePositionRank('2nd Place'), 2);
  assert.equal(parsePositionRank('no rank'), null);
  assert.equal(parsePositionRank('99'), null);

  assert.equal(formatFourBotzPosition({ teamPosition: '#3', rankings: [] }), '#3');
  assert.equal(
    formatFourBotzPosition({
      rankings: [
        { rank: 1, teamName: 'Other Team', kills: 5, placementPts: 12, totalPts: 17 },
        { rank: 2, teamName: '4BOTZ ESPORTS', kills: 8, placementPts: 9, totalPts: 17 },
      ],
    }),
    '#2'
  );
  assert.equal(formatFourBotzPosition({ rankings: [] }), null);

  const board = buildLeaderboardFromResults([
    {
      id: 'res-pos',
      matchTitle: 'Evening Scrim',
      date: '2026-12-25',
      map: 'Bermuda',
      matchType: 'Paid Scrim',
      teamPosition: '#2',
      winnerKills: 7,
      published: true,
      isDemo: false,
      ownerId: 'admin',
    },
  ]);
  assert.equal(board.length, 1);
  assert.equal(board[0].teamName, '4BOTZ ESPORTS');
  assert.equal(board[0].placementPts, 9);
  assert.equal(board[0].killPts, 7);
  assert.equal(board[0].totalPts, 16);
});

test('detail hash builder and parser handle valid and invalid routes safely', () => {
  assert.equal(buildDetailHash('result', 'results-123-abc'), '#detail/result/results-123-abc');
  assert.deepEqual(parseDetailHash('#detail/free-scrim/free-1'), { kind: 'free-scrim', id: 'free-1' });
  assert.deepEqual(parseDetailHash('#/detail/announcement/ann_42?foo=bar'), { kind: 'announcement', id: 'ann_42' });
  assert.equal(parseDetailHash('#detail/invalid/abc'), null);
  assert.equal(parseDetailHash('#detail/result/../secret'), null);
  assert.equal(parseDetailHash('#scrims'), null);
});

test('leaderboard respects explicit position points and booyahs on results and ranking rows', () => {
  const customBoard = buildLeaderboardFromResults([
    {
      id: 'res-custom',
      matchTitle: 'Custom Finals Day 1',
      date: '2026-12-25',
      map: 'Bermuda',
      matchType: 'Tournament',
      teamPosition: '#2',
      teamPlacementPts: 15,
      teamBooyahs: 2,
      winnerKills: 18,
      published: true,
      isDemo: false,
      ownerId: 'admin',
    },
    {
      id: 'res-multi',
      matchTitle: 'Custom Finals Day 2',
      date: '2026-12-26',
      map: 'Purgatory',
      matchType: 'Tournament',
      published: true,
      isDemo: false,
      ownerId: 'admin',
      rankings: [
        { rank: 2, teamName: '4BOTZ ESPORTS', kills: 9, placementPts: 14, booyahs: 1, totalPts: 23 },
        { rank: 1, teamName: 'Team Nova', kills: 6, placementPts: 12, booyahs: 0, totalPts: 18 },
      ],
    },
  ]);

  const botz = customBoard.find((r) => r.teamName === '4BOTZ ESPORTS');
  assert.ok(botz);
  assert.equal(botz.matchesPlayed, 2);
  assert.equal(botz.placementPts, 29);
  assert.equal(botz.killPts, 27);
  assert.equal(botz.booyahs, 3);
  assert.equal(botz.totalPts, 56);

  const nova = customBoard.find((r) => r.teamName === 'Team Nova');
  assert.ok(nova);
  assert.equal(nova.booyahs, 0);
  assert.equal(nova.totalPts, 18);
});
