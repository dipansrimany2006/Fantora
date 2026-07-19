export const TEAM_RULES = {
  totalPlayers: 11,
  budget: 100,
  maxFromOneTeam: 7,
  minGK: 1, maxGK: 1,
  minDEF: 3, maxDEF: 5,
  minMID: 3, maxMID: 5,
  minFWD: 1, maxFWD: 3,
};

export const SCORING = {
  goal:       { FWD: 12, MID: 12, DEF: 16, GK: 16 },
  assist:     8,
  keyPass:    1,
  savesPer3:  1,
  cleanSheet: { GK: 4, DEF: 4, MID: 1, FWD: 0 },
  yellowCard: -2,
  redCard:    -4,
  playingXI:  2,
  captain:    2,
  viceCaptain: 1.5,
};

export interface Fixture {
  id: string;
  txFixtureId?: number;  // TxOdds FixtureId for live data (undefined for mock fixtures)
  homeTeam: string;
  awayTeam: string;
  homeFlag: string;
  awayFlag: string;
  homeAbbr: string;
  awayAbbr: string;
  homeColor: string;
  awayColor: string;
  homeLogo: string;
  awayLogo: string;
  kickoff: Date;
  competition: string;
  stadium: string;
}

export interface Player {
  id: string;
  name: string;
  shortName: string;
  team: string;
  teamAbbr: string;
  teamColor: string;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  cost: number;
  rating: number;
  xMinutes: number;
  avatarSeed: string;
  photoUrl: string;
  selectionPct: number;
  recentPoints: number;
}

export const avatarUrl = (seed: string) =>
  `https://api.dicebear.com/9.x/avataaars/png?seed=${seed}&size=128&backgroundColor=1a1a2e,16213e,0f3460`;

export interface MatchEvent {
  id: string;
  minute: number;
  type: 'goal' | 'assist' | 'card_yellow' | 'card_red' | 'key_pass' | 'save' | 'penalty';
  playerId: string;
  playerName: string;
  team: string;
  points: number;
  description: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'opponent';
  text: string;
  time: string;
}

const now = new Date();
const addMin = (m: number) => new Date(now.getTime() + m * 60000);

export const fixtures: Fixture[] = [
  {
    id: 'f1',
    homeTeam: 'Argentina', awayTeam: 'France',
    homeFlag: '🇦🇷', awayFlag: '🇫🇷',
    homeAbbr: 'ARG', awayAbbr: 'FRA',
    homeColor: '#74ACDF', awayColor: '#002395',
    homeLogo: 'https://r2.thesportsdb.com/images/media/team/badge/3zplhu1726167477.png',
    awayLogo: 'https://r2.thesportsdb.com/images/media/team/badge/p3n0z51726166851.png',
    kickoff: addMin(22),
    competition: 'World Cup Final', stadium: 'Lusail Stadium',
  },
  {
    id: 'f2',
    homeTeam: 'Man City', awayTeam: 'Real Madrid',
    homeFlag: '🔵', awayFlag: '⚪',
    homeAbbr: 'MCI', awayAbbr: 'RMA',
    homeColor: '#6CABDD', awayColor: '#FEBE10',
    homeLogo: 'https://r2.thesportsdb.com/images/media/team/badge/vwpvry1467462651.png',
    awayLogo: 'https://r2.thesportsdb.com/images/media/team/badge/vwvwrw1473502969.png',
    kickoff: addMin(55),
    competition: 'Champions League', stadium: 'Etihad Stadium',
  },
  {
    id: 'f3',
    homeTeam: 'Barcelona', awayTeam: 'Bayern Munich',
    homeFlag: '🔴', awayFlag: '🔴',
    homeAbbr: 'BAR', awayAbbr: 'BAY',
    homeColor: '#A50044', awayColor: '#DC052D',
    homeLogo: 'https://r2.thesportsdb.com/images/media/team/badge/k4zo0k1641767927.png',
    awayLogo: 'https://r2.thesportsdb.com/images/media/team/badge/01ogkh1716960412.png',
    kickoff: addMin(142),
    competition: 'Champions League', stadium: 'Camp Nou',
  },
  {
    id: 'f4',
    homeTeam: 'Brazil', awayTeam: 'England',
    homeFlag: '🇧🇷', awayFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    homeAbbr: 'BRA', awayAbbr: 'ENG',
    homeColor: '#009C3B', awayColor: '#CF081F',
    homeLogo: 'https://r2.thesportsdb.com/images/media/team/badge/jl6dip1726167280.png',
    awayLogo: 'https://r2.thesportsdb.com/images/media/team/badge/vf5ttc1726166739.png',
    kickoff: addMin(210),
    competition: 'International Friendly', stadium: 'Wembley Stadium',
  },
];

// p1-p16: original IDs kept for event compatibility
// p17-p24: extra ARG, p25-p32: extra FRA
type RawPlayer = Omit<Player, 'photoUrl'>;

export const getPlayers = (fixture: Fixture): Player[] => {
  const raw: RawPlayer[] = [
    // ── Argentina ────────────────────────────────────────────────────────────
    { id: 'p1',  name: 'Emiliano Martínez',   shortName: 'E. Martínez',    team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'GK',  cost: 8.5,  rating: 88, xMinutes: 90, avatarSeed: 'em',  selectionPct: 72, recentPoints: 28 },
    { id: 'p17', name: 'Gerónimo Rulli',       shortName: 'G. Rulli',       team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'GK',  cost: 6.5,  rating: 76, xMinutes: 0,  avatarSeed: 'gr',  selectionPct: 8,  recentPoints: 12 },
    { id: 'p2',  name: 'Nahuel Molina',        shortName: 'N. Molina',      team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'DEF', cost: 8.0,  rating: 82, xMinutes: 85, avatarSeed: 'nm',  selectionPct: 45, recentPoints: 18 },
    { id: 'p3',  name: 'Cristian Romero',      shortName: 'C. Romero',      team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'DEF', cost: 9.0,  rating: 85, xMinutes: 90, avatarSeed: 'cr',  selectionPct: 62, recentPoints: 22 },
    { id: 'p18', name: 'Nicolás Otamendi',     shortName: 'N. Otamendi',    team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'DEF', cost: 8.5,  rating: 82, xMinutes: 90, avatarSeed: 'no',  selectionPct: 38, recentPoints: 16 },
    { id: 'p19', name: 'Marcos Acuña',         shortName: 'M. Acuña',       team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'DEF', cost: 7.5,  rating: 79, xMinutes: 70, avatarSeed: 'ma',  selectionPct: 22, recentPoints: 10 },
    { id: 'p20', name: 'Nicolás Tagliafico',   shortName: 'N. Tagliafico',  team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'DEF', cost: 7.5,  rating: 78, xMinutes: 75, avatarSeed: 'nt',  selectionPct: 18, recentPoints: 8  },
    { id: 'p4',  name: 'Rodrigo De Paul',      shortName: 'R. De Paul',     team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'MID', cost: 9.0,  rating: 86, xMinutes: 88, avatarSeed: 'rdp', selectionPct: 67, recentPoints: 26 },
    { id: 'p5',  name: 'Alexis Mac Allister',  shortName: 'A. Mac Allister',team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'MID', cost: 9.5,  rating: 85, xMinutes: 80, avatarSeed: 'ama', selectionPct: 71, recentPoints: 24 },
    { id: 'p6',  name: 'Ángel Di María',       shortName: 'Á. Di María',    team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'MID', cost: 9.0,  rating: 87, xMinutes: 72, avatarSeed: 'adm', selectionPct: 58, recentPoints: 20 },
    { id: 'p21', name: 'Enzo Fernández',       shortName: 'E. Fernández',   team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'MID', cost: 8.5,  rating: 83, xMinutes: 78, avatarSeed: 'ef',  selectionPct: 42, recentPoints: 16 },
    { id: 'p22', name: 'Leandro Paredes',      shortName: 'L. Paredes',     team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'MID', cost: 7.5,  rating: 79, xMinutes: 65, avatarSeed: 'lp',  selectionPct: 14, recentPoints: 10 },
    { id: 'p7',  name: 'Lionel Messi',         shortName: 'L. Messi',       team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'FWD', cost: 10.5, rating: 95, xMinutes: 90, avatarSeed: 'lm',  selectionPct: 94, recentPoints: 58 },
    { id: 'p8',  name: 'Julián Álvarez',       shortName: 'J. Álvarez',     team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'FWD', cost: 9.5,  rating: 84, xMinutes: 82, avatarSeed: 'ja',  selectionPct: 76, recentPoints: 30 },
    { id: 'p23', name: 'Lautaro Martínez',     shortName: 'L. Martínez',    team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'FWD', cost: 9.0,  rating: 83, xMinutes: 60, avatarSeed: 'lm2', selectionPct: 45, recentPoints: 22 },
    { id: 'p24', name: 'Paulo Dybala',         shortName: 'P. Dybala',      team: fixture.homeTeam, teamAbbr: fixture.homeAbbr, teamColor: fixture.homeColor, position: 'FWD', cost: 8.5,  rating: 82, xMinutes: 55, avatarSeed: 'pd',  selectionPct: 28, recentPoints: 14 },

    // ── France ────────────────────────────────────────────────────────────────
    { id: 'p9',  name: 'Hugo Lloris',          shortName: 'H. Lloris',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'GK',  cost: 8.0,  rating: 87, xMinutes: 90, avatarSeed: 'hl',  selectionPct: 68, recentPoints: 24 },
    { id: 'p25', name: 'Mike Maignan',         shortName: 'M. Maignan',     team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'GK',  cost: 7.0,  rating: 84, xMinutes: 0,  avatarSeed: 'mm',  selectionPct: 12, recentPoints: 14 },
    { id: 'p10', name: 'Jules Koundé',         shortName: 'J. Koundé',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'DEF', cost: 8.5,  rating: 84, xMinutes: 90, avatarSeed: 'jk',  selectionPct: 51, recentPoints: 16 },
    { id: 'p11', name: 'Raphaël Varane',       shortName: 'R. Varane',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'DEF', cost: 8.5,  rating: 83, xMinutes: 85, avatarSeed: 'rv',  selectionPct: 47, recentPoints: 14 },
    { id: 'p26', name: 'Dayot Upamecano',      shortName: 'D. Upamecano',   team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'DEF', cost: 8.0,  rating: 82, xMinutes: 90, avatarSeed: 'du',  selectionPct: 33, recentPoints: 12 },
    { id: 'p27', name: 'Théo Hernandez',       shortName: 'T. Hernandez',   team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'DEF', cost: 8.5,  rating: 83, xMinutes: 88, avatarSeed: 'th',  selectionPct: 55, recentPoints: 18 },
    { id: 'p28', name: 'Benjamin Pavard',      shortName: 'B. Pavard',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'DEF', cost: 7.5,  rating: 80, xMinutes: 75, avatarSeed: 'bp',  selectionPct: 22, recentPoints: 10 },
    { id: 'p12', name: 'Aurélien Tchouaméni',  shortName: 'A. Tchouaméni',  team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'MID', cost: 8.5,  rating: 83, xMinutes: 85, avatarSeed: 'at',  selectionPct: 53, recentPoints: 20 },
    { id: 'p13', name: 'Antoine Griezmann',    shortName: 'A. Griezmann',   team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'MID', cost: 9.5,  rating: 89, xMinutes: 88, avatarSeed: 'ag',  selectionPct: 79, recentPoints: 32 },
    { id: 'p14', name: 'Ousmane Dembélé',      shortName: 'O. Dembélé',     team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'MID', cost: 9.0,  rating: 85, xMinutes: 75, avatarSeed: 'od',  selectionPct: 64, recentPoints: 18 },
    { id: 'p29', name: 'Adrien Rabiot',        shortName: 'A. Rabiot',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'MID', cost: 7.5,  rating: 80, xMinutes: 70, avatarSeed: 'ar',  selectionPct: 18, recentPoints: 12 },
    { id: 'p30', name: 'Eduardo Camavinga',    shortName: 'E. Camavinga',   team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'MID', cost: 7.5,  rating: 81, xMinutes: 72, avatarSeed: 'ec',  selectionPct: 16, recentPoints: 10 },
    { id: 'p15', name: 'Kylian Mbappé',        shortName: 'K. Mbappé',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'FWD', cost: 10.5, rating: 95, xMinutes: 90, avatarSeed: 'km',  selectionPct: 93, recentPoints: 54 },
    { id: 'p16', name: 'Olivier Giroud',       shortName: 'O. Giroud',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'FWD', cost: 8.0,  rating: 82, xMinutes: 70, avatarSeed: 'og',  selectionPct: 38, recentPoints: 16 },
    { id: 'p31', name: 'Kingsley Coman',       shortName: 'K. Coman',       team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'FWD', cost: 8.0,  rating: 81, xMinutes: 65, avatarSeed: 'kc',  selectionPct: 25, recentPoints: 10 },
    { id: 'p32', name: 'Marcus Thuram',        shortName: 'M. Thuram',      team: fixture.awayTeam, teamAbbr: fixture.awayAbbr, teamColor: fixture.awayColor, position: 'FWD', cost: 8.0,  rating: 80, xMinutes: 60, avatarSeed: 'mt',  selectionPct: 20, recentPoints: 8  },
  ];
  return raw.map(p => ({ ...p, photoUrl: avatarUrl(p.avatarSeed) }));
};

// IDs p1-p32 match the events below — keep these stable
export const DEFAULT_MY_SQUAD    = 'p9,p3,p10,p20,p2,p5,p13,p4,p7,p8,p15';
export const DEFAULT_CAPTAIN     = 'p7';  // Messi
export const DEFAULT_VC          = 'p15'; // Mbappé
export const OPP_SQUAD_IDS       = ['p1','p11','p27','p3','p6','p14','p12','p21','p15','p7','p16'];
export const OPP_CAPTAIN_ID      = 'p15'; // Mbappé 2x
export const OPP_VC_ID           = 'p7';  // Messi 1.5x

// Dream11-style points (goal FWD=12, assist=8, key_pass=1, save=3, yellow=-2)
export const simulatedEvents: MatchEvent[] = [
  { id: 'e1',  minute: 6,  type: 'key_pass',    playerId: 'p13', playerName: 'Griezmann',  team: 'France',    points: 1,   description: 'Griezmann threads a brilliant key pass' },
  { id: 'e2',  minute: 13, type: 'goal',         playerId: 'p7',  playerName: 'Messi',      team: 'Argentina', points: 12,  description: "GOAL! Messi tucks it past Lloris — Argentina lead!" },
  { id: 'e3',  minute: 19, type: 'save',         playerId: 'p9',  playerName: 'Lloris',     team: 'France',    points: 3,   description: 'Lloris! Three saves in quick succession' },
  { id: 'e4',  minute: 24, type: 'card_yellow',  playerId: 'p12', playerName: 'Tchouaméni', team: 'France',    points: -2,  description: 'Tchouaméni booked for a cynical foul' },
  { id: 'e5',  minute: 28, type: 'key_pass',     playerId: 'p5',  playerName: 'Mac Allister', team: 'Argentina', points: 1, description: 'Mac Allister wins the corner with a clever pass' },
  { id: 'e6',  minute: 35, type: 'goal',         playerId: 'p8',  playerName: 'J. Álvarez', team: 'Argentina', points: 12,  description: "GOAL! Álvarez doubles Argentina's lead!" },
  { id: 'e7',  minute: 35, type: 'assist',       playerId: 'p4',  playerName: 'De Paul',    team: 'Argentina', points: 8,   description: 'De Paul with the inch-perfect assist' },
  { id: 'e8',  minute: 50, type: 'penalty',      playerId: 'p15', playerName: 'Mbappé',     team: 'France',    points: 12,  description: "PENALTY GOAL! Mbappé steps up and scores — France are back!" },
  { id: 'e9',  minute: 57, type: 'goal',         playerId: 'p15', playerName: 'Mbappé',     team: 'France',    points: 12,  description: "GOAL! Mbappé! He strikes again — It's 2-2!" },
  { id: 'e10', minute: 62, type: 'key_pass',     playerId: 'p6',  playerName: 'Di María',   team: 'Argentina', points: 1,   description: 'Di María pulls off a stunning switch pass' },
  { id: 'e11', minute: 71, type: 'save',         playerId: 'p1',  playerName: 'E. Martínez', team: 'Argentina', points: 3,  description: 'Martínez! Point-blank save keeps Argentina in it!' },
  { id: 'e12', minute: 79, type: 'key_pass',     playerId: 'p13', playerName: 'Griezmann',  team: 'France',    points: 1,   description: 'Griezmann into feet — dangerous position' },
  { id: 'e13', minute: 85, type: 'goal',         playerId: 'p7',  playerName: 'Messi',      team: 'Argentina', points: 12,  description: "GOAL! MESSI! He's done it again — Argentina lead 3-2!" },
];

export const mockChatMessages: ChatMessage[] = [
  { id: 'c1', sender: 'opponent', text: 'Messi better not score 😅', time: '18:03' },
  { id: 'c2', sender: 'me',       text: 'He will 👀',                time: '18:04' },
  { id: 'c3', sender: 'opponent', text: 'NOOOOO',                    time: '18:14' },
  { id: 'c4', sender: 'me',       text: 'told you 😂',               time: '18:14' },
  { id: 'c5', sender: 'opponent', text: 'Mbappé incoming…',          time: '18:51' },
  { id: 'c6', sender: 'opponent', text: 'PENALTY LETSSS GOOO 🔥',    time: '18:51' },
  { id: 'c7', sender: 'me',       text: 'still got Messi tho 👑',    time: '18:58' },
  { id: 'c8', sender: 'opponent', text: 'gg bro 🤝',                 time: '19:06' },
];
