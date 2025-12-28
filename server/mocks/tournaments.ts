import type { Tournament, Team, Round, Score, Leaderboard, LeaderboardEntry } from '@shared/domain';

// Helper to get dates relative to "now" for realistic demo
function getRelativeDate(daysFromNow: number, hours = 0, minutes = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export const mockTournaments: Tournament[] = [
  {
    id: 'tourn-001',
    tripId: 'trip-001',
    name: 'Pinehurst Ryder Cup',
    format: 'ryder_cup',
    rules: 'Team match play over 3 rounds. Points awarded for match wins (1), halves (0.5). Team with most points wins.',
    handicapMethod: '80% of course handicap',
    prizePool: 500,
    isActive: true,
  },
];

export const mockTeams: Team[] = [
  {
    id: 'team-red',
    tournamentId: 'tourn-001',
    name: 'Team Red',
    color: '#DC2626',
    memberIds: ['member-001', 'member-002', 'member-005'], // Marcus, Jake, Tommy
  },
  {
    id: 'team-blue',
    tournamentId: 'tourn-001',
    name: 'Team Blue',
    color: '#2563EB',
    memberIds: ['member-003', 'member-004', 'member-006'], // Devon, Ryan, Alex
  },
];

export const mockRounds: Round[] = [
  {
    id: 'round-001',
    tournamentId: 'tourn-001',
    name: 'Round 1 - Pinehurst No. 2',
    courseName: 'Pinehurst No. 2',
    courseRating: 75.3,
    slopeRating: 136,
    parByHole: [4, 4, 4, 4, 5, 3, 4, 3, 4, 4, 5, 4, 4, 4, 3, 4, 3, 5],
    date: getRelativeDate(0, 10, 30),
    isComplete: false,
  },
  {
    id: 'round-002',
    tournamentId: 'tourn-001',
    name: 'Round 2 - Pinehurst No. 4',
    courseName: 'Pinehurst No. 4',
    courseRating: 73.8,
    slopeRating: 131,
    parByHole: [4, 5, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 4],
    date: getRelativeDate(1, 8, 30),
    isComplete: false,
  },
  {
    id: 'round-003',
    tournamentId: 'tourn-001',
    name: 'Final Round - Pinehurst No. 2',
    courseName: 'Pinehurst No. 2',
    courseRating: 75.3,
    slopeRating: 136,
    parByHole: [4, 4, 4, 4, 5, 3, 4, 3, 4, 4, 5, 4, 4, 4, 3, 4, 3, 5],
    date: getRelativeDate(2, 9, 0),
    isComplete: false,
  },
];

// Partial scores (round in progress)
export const mockScores: Score[] = [
  // Round 1 scores (in progress through hole 6)
  {
    id: 'score-001',
    roundId: 'round-001',
    guestId: 'member-001', // Marcus (hdcp 8)
    teamId: 'team-red',
    holeScores: [4, 5, 4, 4, 5, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 25,
    netScore: -1,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 45),
  },
  {
    id: 'score-002',
    roundId: 'round-001',
    guestId: 'member-002', // Jake (hdcp 14)
    teamId: 'team-red',
    holeScores: [5, 5, 5, 5, 6, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 30,
    netScore: 1,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 45),
  },
  {
    id: 'score-003',
    roundId: 'round-001',
    guestId: 'member-003', // Devon (hdcp 22)
    teamId: 'team-blue',
    holeScores: [6, 6, 5, 5, 7, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 33,
    netScore: 0,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 50),
  },
  {
    id: 'score-004',
    roundId: 'round-001',
    guestId: 'member-004', // Ryan (hdcp 4)
    teamId: 'team-blue',
    holeScores: [4, 4, 4, 3, 5, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 23,
    netScore: -2,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 40),
  },
  {
    id: 'score-005',
    roundId: 'round-001',
    guestId: 'member-005', // Tommy (hdcp 18)
    teamId: 'team-red',
    holeScores: [5, 6, 5, 5, 6, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 31,
    netScore: 1,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 48),
  },
  {
    id: 'score-006',
    roundId: 'round-001',
    guestId: 'member-006', // Alex (hdcp 16)
    teamId: 'team-blue',
    holeScores: [5, 5, 5, 4, 6, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    totalStrokes: 28,
    netScore: -1,
    points: 0,
    confirmed: false,
    submittedAt: getRelativeDate(0, 12, 42),
  },
];

export function computeLeaderboard(tournamentId: string): Leaderboard {
  const tournament = mockTournaments.find(t => t.id === tournamentId);
  if (!tournament) {
    return { tournamentId, format: 'scramble', entries: [], lastUpdated: new Date() };
  }

  // For Ryder Cup format, compute team totals
  const teamScores: Record<string, { totalNet: number; name: string; color: string }> = {};
  
  mockTeams.filter(t => t.tournamentId === tournamentId).forEach(team => {
    teamScores[team.id] = { totalNet: 0, name: team.name, color: team.color || '#888' };
  });

  mockScores.forEach(score => {
    if (score.teamId && teamScores[score.teamId]) {
      teamScores[score.teamId].totalNet += score.netScore || 0;
    }
  });

  const entries: LeaderboardEntry[] = Object.entries(teamScores)
    .map(([teamId, data], index) => ({
      rank: 0,
      entityId: teamId,
      entityName: data.name,
      isTeam: true,
      totalScore: data.totalNet,
      roundScores: [data.totalNet],
      thru: 6,
      today: data.totalNet,
    }))
    .sort((a, b) => a.totalScore - b.totalScore);

  entries.forEach((entry, idx) => {
    entry.rank = idx + 1;
  });

  return {
    tournamentId,
    format: tournament.format,
    entries,
    lastUpdated: new Date(),
  };
}

export function getTournamentsByTrip(tripId: string): Tournament[] {
  return mockTournaments.filter(t => t.tripId === tripId);
}

export function getTeamsByTournament(tournamentId: string): Team[] {
  return mockTeams.filter(t => t.tournamentId === tournamentId);
}

export function getRoundsByTournament(tournamentId: string): Round[] {
  return mockRounds.filter(r => r.tournamentId === tournamentId);
}

export function getScoresByRound(roundId: string): Score[] {
  return mockScores.filter(s => s.roundId === roundId);
}
