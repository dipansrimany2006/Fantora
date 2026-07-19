// World Cup 2026 team data: color + logo lookup keyed by TxOdds team name

interface TeamData {
  color: string;
  logo: string;
}

const flag = (iso2: string) => `https://flagcdn.com/w80/${iso2}.png`;

const TEAM_MAP: Record<string, TeamData> = {
  // ── Teams with verified TheSportsDB badges ─────────────────────────────────
  Argentina: {
    color: '#74ACDF',
    logo: 'https://r2.thesportsdb.com/images/media/team/badge/3zplhu1726167477.png',
  },
  France: {
    color: '#002395',
    logo: 'https://r2.thesportsdb.com/images/media/team/badge/p3n0z51726166851.png',
  },
  Brazil: {
    color: '#009C3B',
    logo: 'https://r2.thesportsdb.com/images/media/team/badge/jl6dip1726167280.png',
  },
  England: {
    color: '#CF081F',
    logo: 'https://r2.thesportsdb.com/images/media/team/badge/vf5ttc1726166739.png',
  },

  // ── Flag CDN logos ─────────────────────────────────────────────────────────
  Spain:          { color: '#AA151B', logo: flag('es') },
  Germany:        { color: '#000000', logo: flag('de') },
  Netherlands:    { color: '#FF6600', logo: flag('nl') },
  Portugal:       { color: '#006600', logo: flag('pt') },
  Belgium:        { color: '#EF3340', logo: flag('be') },
  Croatia:        { color: '#FF0000', logo: flag('hr') },
  Uruguay:        { color: '#5EB6E4', logo: flag('uy') },
  Mexico:         { color: '#006847', logo: flag('mx') },
  USA:            { color: '#002868', logo: flag('us') },
  'United States':{ color: '#002868', logo: flag('us') },
  Canada:         { color: '#FF0000', logo: flag('ca') },
  Morocco:        { color: '#C1272D', logo: flag('ma') },
  Senegal:        { color: '#00853F', logo: flag('sn') },
  Australia:      { color: '#00008B', logo: flag('au') },
  Japan:          { color: '#BC002D', logo: flag('jp') },
  'South Korea':  { color: '#003478', logo: flag('kr') },
  Korea:          { color: '#003478', logo: flag('kr') },
  'Saudi Arabia': { color: '#006C35', logo: flag('sa') },
  Iran:           { color: '#239F40', logo: flag('ir') },
  Ecuador:        { color: '#FFD100', logo: flag('ec') },
  Ghana:          { color: '#006B3F', logo: flag('gh') },
  Cameroon:       { color: '#007A5E', logo: flag('cm') },
  Tunisia:        { color: '#E70013', logo: flag('tn') },
  Switzerland:    { color: '#FF0000', logo: flag('ch') },
  Denmark:        { color: '#C60C30', logo: flag('dk') },
  Poland:         { color: '#DC143C', logo: flag('pl') },
  Serbia:         { color: '#C6363C', logo: flag('rs') },
  'Costa Rica':   { color: '#002B7F', logo: flag('cr') },
  Wales:          { color: '#C8102E', logo: flag('gb-wls') },
  Qatar:          { color: '#8D1B3D', logo: flag('qa') },
  Panama:         { color: '#DA121A', logo: flag('pa') },
  Cuba:           { color: '#002A8F', logo: flag('cu') },
  Honduras:       { color: '#0073CF', logo: flag('hn') },
  'El Salvador':  { color: '#0F47AF', logo: flag('sv') },
  Guatemala:      { color: '#4997D0', logo: flag('gt') },
  Trinidad:       { color: '#CE1126', logo: flag('tt') },
  'Trinidad and Tobago': { color: '#CE1126', logo: flag('tt') },
  Jamaica:        { color: '#000000', logo: flag('jm') },
  'New Zealand':  { color: '#00247D', logo: flag('nz') },
  Algeria:        { color: '#006233', logo: flag('dz') },
  Egypt:          { color: '#CE1126', logo: flag('eg') },
  Nigeria:        { color: '#008751', logo: flag('ng') },
  Mali:           { color: '#009A00', logo: flag('ml') },
  'Cape Verde':   { color: '#003893', logo: flag('cv') },
  "Côte d'Ivoire":   { color: '#F77F00', logo: flag('ci') },
  'Ivory Coast':     { color: '#F77F00', logo: flag('ci') },
  'DR Congo':     { color: '#007FFF', logo: flag('cd') },
  'Congo DR':     { color: '#007FFF', logo: flag('cd') },
  Kuwait:         { color: '#007A3D', logo: flag('kw') },
  Iraq:           { color: '#CE1126', logo: flag('iq') },
  Uzbekistan:     { color: '#1EB53A', logo: flag('uz') },
  Indonesia:      { color: '#CE1126', logo: flag('id') },
  Thailand:       { color: '#A51931', logo: flag('th') },
  Venezuela:      { color: '#CF142B', logo: flag('ve') },
  Bolivia:        { color: '#D52B1E', logo: flag('bo') },
  Chile:          { color: '#D52B1E', logo: flag('cl') },
  Paraguay:       { color: '#D52B1E', logo: flag('py') },
  Peru:           { color: '#D91023', logo: flag('pe') },
  Colombia:       { color: '#FCD116', logo: flag('co') },
};

const DEFAULT: TeamData = {
  color: '#6B5CF8',
  logo: flag('un'),
};

/**
 * Returns { color, logo } for a team name as returned by the TxOdds API.
 * Falls back to a purple default + UN flag if the team is not in the map.
 */
export function getTeamData(name: string): TeamData {
  return TEAM_MAP[name] ?? DEFAULT;
}
