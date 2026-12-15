export type TeamBrand = {
  name: string
  short: string
  /** Crest background. */
  color: string
  /** Text colour on top of `color`. */
  ink: string
  /** Chart colour: same hue, lightened for a near-black background. */
  mark: string
}

/**
 * Colour is taken from each franchise's real identity, but this is an
 * independent design: the crests are typographic tiles, not reproductions
 * of the official trademarks.
 */
export const TEAMS: TeamBrand[] = [
  { name: 'Mumbai Indians', short: 'MI', color: '#1e63c8', ink: '#ffffff', mark: '#4c86e0' },
  { name: 'Royal Challengers Bengaluru', short: 'RCB', color: '#c1132c', ink: '#ffffff', mark: '#e34a5e' },
  { name: 'Delhi Capitals', short: 'DC', color: '#123c8c', ink: '#ffffff', mark: '#4674c9' },
  { name: 'Punjab Kings', short: 'PBKS', color: '#d8322e', ink: '#ffffff', mark: '#ea6a62' },
  { name: 'Kolkata Knight Riders', short: 'KKR', color: '#4b2e83', ink: '#ffffff', mark: '#8763c9' },
  { name: 'Chennai Super Kings', short: 'CSK', color: '#f5c518', ink: '#17120a', mark: '#f5c518' },
  { name: 'Rajasthan Royals', short: 'RR', color: '#de1385', ink: '#ffffff', mark: '#ee5aa8' },
  { name: 'Sunrisers Hyderabad', short: 'SRH', color: '#f26522', ink: '#1a0f05', mark: '#f58a55' },
  { name: 'Gujarat Titans', short: 'GT', color: '#a98b52', ink: '#17120a', mark: '#c7aa74' },
  { name: 'Deccan Chargers', short: 'DCH', color: '#2f6ba8', ink: '#ffffff', mark: '#5c95cf' },
  { name: 'Lucknow Super Giants', short: 'LSG', color: '#4fb0e8', ink: '#062430', mark: '#79c7f2' },
  { name: 'Pune Warriors', short: 'PWI', color: '#2d7fbf', ink: '#ffffff', mark: '#5aa5da' },
  { name: 'Rising Pune Supergiant', short: 'RPS', color: '#7a3e9d', ink: '#ffffff', mark: '#a678c8' },
  { name: 'Gujarat Lions', short: 'GL', color: '#e2452f', ink: '#ffffff', mark: '#ec7059' },
  { name: 'Kochi Tuskers Kerala', short: 'KTK', color: '#e8871e', ink: '#17120a', mark: '#f0a44f' },
]

/**
 * Older Cricsheet files use names the database has since renamed.
 */
const ALIASES: Record<string, string> = {
  'royal challengers bangalore': 'RCB',
  'delhi daredevils': 'DC',
  'kings xi punjab': 'PBKS',
  'pune warriors india': 'PWI',
  'rising pune supergiants': 'RPS',
}

/**
 * Populate once you have licensed logo files in `frontend/public/teams/`.
 * Keyed by shortName. While empty, nothing is requested and no 404s appear.
 */
export const TEAM_IMAGES: Record<string, string> = {}

const BY_SHORT = new Map(TEAMS.map((team) => [team.short, team]))
const BY_NAME = new Map(TEAMS.map((team) => [team.name.toLowerCase(), team]))

export function teamBrand(nameOrShort: string): TeamBrand | null {
  const key = (nameOrShort ?? '').trim()
  if (!key) return null

  const byShort = BY_SHORT.get(key.toUpperCase())
  if (byShort) return byShort

  const byName = BY_NAME.get(key.toLowerCase())
  if (byName) return byName

  const alias = ALIASES[key.toLowerCase()]
  return alias ? (BY_SHORT.get(alias) ?? null) : null
}