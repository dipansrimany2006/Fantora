// TxOdds World Cup API service
// Base URL: https://txline.txodds.com

const BASE_URL = 'https://txline-dev.txodds.com';

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface TxFixture {
  FixtureId: number;
  StartTime: string;       // ISO string
  Competition: string;
  CompetitionId: number;
  Participant1: string;    // home team name (when Participant1IsHome=true)
  Participant2: string;    // away team name
  Participant1Id: number;
  Participant2Id: number;
  Participant1IsHome: boolean;
  Ts: string;
}

export interface TxClockData {
  mm: number;
  ss: number;
}

export interface TxScoreSoccer {
  homeScore: number;
  awayScore: number;
}

export interface TxDataSoccer {
  action: string;
  type: string;
  participant: string;
  player: string;
  minute: number;
}

export interface TxScore {
  fixtureId: number;
  gameState: number;  // 1=NotStarted, 2=H1, 3=HT, 4=H2, 9=Finished, 19=Postponed
  ts: string;
  seq: number;
  clock?: TxClockData;
  scoreSoccer?: TxScoreSoccer;
  dataSoccer?: TxDataSoccer;
  stats?: Record<string, number>;
  // stats keys: "1"=team1 goals, "2"=team2 goals, "3"=team1 yellow,
  //             "4"=team2 yellow, "5"=team1 red, "6"=team2 red
}

// ── Module-level JWT cache ────────────────────────────────────────────────────

// Switch between mainnet and devnet here
// Mainnet: https://txline.txodds.com (requires activated API token via Solana wallet)
// Devnet:  https://txline-dev.txodds.com (for testing)
let cachedJwt: string | null = null;

export async function getGuestJwt(): Promise<string> {
  if (cachedJwt) return cachedJwt;

  const res = await fetch(`${BASE_URL}/auth/guest/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`TxOdds auth failed: ${res.status}`);
  }

  const data = await res.json();
  console.log('[TxOdds] Auth response keys:', Object.keys(data));
  cachedJwt = data.token as string;
  console.log('[TxOdds] JWT obtained:', cachedJwt ? 'yes' : 'no (undefined)');
  return cachedJwt;
}

// ── Helper: build request headers ────────────────────────────────────────────

function buildHeaders(jwt: string, apiToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${jwt}`,
    'Content-Type': 'application/json',
  };
  if (apiToken) {
    headers['X-Api-Token'] = apiToken;
  }
  return headers;
}

// ── API calls ─────────────────────────────────────────────────────────────────

export async function fetchFixtures(apiToken?: string): Promise<TxFixture[]> {
  const jwt = await getGuestJwt();
  // World Cup 2026 competition ID — adjust if TxOdds uses a different ID
  const res = await fetch(`${BASE_URL}/api/fixtures/snapshot`, {
    headers: buildHeaders(jwt, apiToken),
  });

  if (!res.ok) {
    throw new Error(`fetchFixtures failed: ${res.status}`);
  }

  const data = await res.json();
  // API may return array directly or wrapped in a property
  return Array.isArray(data) ? data : (data.fixtures ?? data.data ?? []);
}

export async function fetchScoreSnapshot(
  fixtureId: number,
  apiToken?: string,
): Promise<TxScore[]> {
  const jwt = await getGuestJwt();
  const res = await fetch(`${BASE_URL}/api/scores/snapshot/${fixtureId}`, {
    headers: buildHeaders(jwt, apiToken),
  });

  if (!res.ok) {
    throw new Error(`fetchScoreSnapshot failed: ${res.status}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? data : (data.scores ?? data.data ?? []);
}

export async function fetchLiveScores(
  fixtureId: number,
  apiToken?: string,
): Promise<TxScore[]> {
  const jwt = await getGuestJwt();
  const res = await fetch(`${BASE_URL}/api/scores/updates/${fixtureId}`, {
    headers: buildHeaders(jwt, apiToken),
  });

  if (!res.ok) {
    throw new Error(`fetchLiveScores failed: ${res.status}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? data : (data.scores ?? data.data ?? []);
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Returns true when a match is currently in progress. */
export function isLive(gameState: number): boolean {
  return gameState === 2 || gameState === 4; // H1 or H2
}

/** Human-readable label for a game state. */
export function gameStateLabel(gameState: number): string {
  switch (gameState) {
    case 1:  return '';       // NotStarted
    case 2:  return '1ST';   // First half
    case 3:  return 'HT';    // Half time
    case 4:  return '2ND';   // Second half
    case 9:  return 'FT';    // Finished
    case 19: return 'PST';   // Postponed
    default: return '';
  }
}

/** Extract { home, away } score from a TxScore object. */
export function extractScore(score: TxScore): { home: number; away: number } {
  if (score.scoreSoccer) {
    return {
      home: score.scoreSoccer.homeScore,
      away: score.scoreSoccer.awayScore,
    };
  }
  if (score.stats) {
    return {
      home: score.stats['1'] ?? 0,
      away: score.stats['2'] ?? 0,
    };
  }
  return { home: 0, away: 0 };
}

/** Map a TxFixture to the app's Fixture interface shape (partial — caller fills in txFixtureId). */
export function mapToFixture(
  txf: TxFixture,
  getTeamData: (name: string) => { color: string; logo: string },
) {
  // Participant1IsHome tells us which participant is home
  const homeName = txf.Participant1IsHome ? txf.Participant1 : txf.Participant2;
  const awayName = txf.Participant1IsHome ? txf.Participant2 : txf.Participant1;

  const homeData = getTeamData(homeName);
  const awayData = getTeamData(awayName);

  return {
    id: String(txf.FixtureId),
    txFixtureId: txf.FixtureId,
    homeTeam: homeName,
    awayTeam: awayName,
    homeAbbr: homeName.slice(0, 3).toUpperCase(),
    awayAbbr: awayName.slice(0, 3).toUpperCase(),
    homeColor: homeData.color,
    awayColor: awayData.color,
    homeLogo: homeData.logo,
    awayLogo: awayData.logo,
    kickoff: new Date(txf.StartTime),
    competition: txf.Competition,
    stadium: 'World Cup 2026',
    homeFlag: '',
    awayFlag: '',
  };
}
