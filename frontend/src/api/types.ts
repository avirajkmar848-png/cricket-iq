export type SeasonSummary = {
  season: number
  matches: number
}

export type TeamSummary = {
  id: number
  name: string
  shortName: string
}

export type VenueSummary = {
  id: number
  name: string
  city: string | null
}

export type ListResponse<T> = {
  success: boolean
  count: number
  data: T[]
}

export type BattingStats = {
  matches: number
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  centuries: number
  fifties: number
  dots: number
  sr: number
  avg: number
  dotPct: number
}

export type BowlingStats = {
  matches: number
  balls: number
  runs: number
  wickets: number
  dots: number
  economy: number
  average: number
  strikeRate: number
  fourWicketHauls: number
  fiveWicketHauls: number
  dotPct: number
}

export type BattingMetric = 'runs' | 'sr' | 'avg' | 'fours' | 'sixes'
export type BowlingMetric = 'wickets' | 'economy' | 'average' | 'dotPct' | 'strikeRate'
export type LeaderboardEntry<S> = {
  id:number
  rank: number
  name: string
  value: number
  stats: S
}

export type LeaderboardResponse<S> = {
  success: boolean
  metric: string
  count: number
  data: LeaderboardEntry<S>[]
}

export type ScatterEntry<S> = {
  id: number
  name: string
  stats: S
}

export type ScatterResponse<S> = {
  success: boolean
  count: number
  data: ScatterEntry<S>[]
}

export type PlayerSummary = {
  id: number
  name: string
  country: string | null
  role: string | null
  battingHand: 'RIGHT' | 'LEFT' | 'UNKNOWN'
  bowlingType: 'PACE' | 'SPIN' | 'UNKNOWN'
  isWicketkeeper: boolean
}

export type PlayerSeasonStats = {
  season: number
  batting: BattingStats | null
  bowling: BowlingStats | null
}

export type PlayerProfileResponse = {
  success: boolean
  data: {
    player: PlayerSummary
    batting: BattingStats | null
    bowling: BowlingStats | null
    span: { firstSeason: number; lastSeason: number; seasons: number } | null
    seasons: PlayerSeasonStats[]
  }
}

export type SearchResponse = {
  success: boolean
  count: number
  data: PlayerSummary[]
}

export type BattingSplitRow = BattingStats & { label: string }
export type BowlingSplitRow = BowlingStats & { label: string }

export type SplitResponse<S> = {
  success: boolean
  dimension: string
  count: number
  player: { id: number; name: string }
  data: S[]
}

export type BatterVsBowlerRow = {
  bowlerId: number
  bowler: string
  bowlingType: 'PACE' | 'SPIN' | 'UNKNOWN'
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
  sr: number
  avg: number | null
  dotPct: number
}

export type BowlerVsBatterRow = {
  batterId: number
  batter: string
  balls: number
  runs: number
  wickets: number
  dots: number
  economy: number
  average: number | null
  dotPct: number
}

export type MatchupResponse<Row> = {
  success: boolean
  count: number
  player: { id: number; name: string }
  data: Row[]
}

export type DismissalCount = {
  kind: string
  count: number
}

export type HeadToHead = {
  batter: string
  bowler: string
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
  sr: number
  avg: number | null
  dotPct: number
  dismissals: DismissalCount[]
}

export type HeadToHeadResponse = {
  success: boolean
  batter: { id: number; name: string }
  bowler: { id: number; name: string }
  data: HeadToHead
}

export type Leader = 'a' | 'b' | 'tie'

export type ComparisonSide<Stats> = {
  id: number
  name: string
  stats: Stats | null
}

export type CompareResponse<Stats> = {
  success: boolean
  discipline: 'batting' | 'bowling'
  a: ComparisonSide<Stats>
  b: ComparisonSide<Stats>
  leaders: Partial<Record<string, Leader>>
}

export type RadarValue = {
  value: number
  percentile: number
} | null

export type RadarAxis = {
  key: string
  label: string
  format: 'int' | 'dec'
  a: RadarValue
  b: RadarValue
}

export type RadarPlayerInfo = {
  id: number
  name: string
  qualified: boolean
  balls: number
}

export type RadarResponse = {
  success: boolean
  discipline: 'batting' | 'bowling'
  poolSize: number
  minimum: { balls: number; outs?: number; wickets?: number }
  a: RadarPlayerInfo
  b: RadarPlayerInfo
  axes: RadarAxis[]
}

export type PlayerListResponse = {
  success: boolean
  page: number
  pageSize: number
  total: number
  totalPages: number
  data: PlayerSummary[]
}

export type Overview = {
  matches: number
  deliveries: number
  players: number
  teams: number
  venues: number
  seasons: number
  firstSeason: number | null
  lastSeason: number | null
}

export type OverviewResponse = {
  success: boolean
  data: Overview
}

export type Phase = 'POWERPLAY' | 'MIDDLE' | 'DEATH' | 'SUPEROVER'

export type SimilarRow<Stats> = {
  id: number
  name: string
  score: number
  balls: number
  traits: string[]
  stats: Stats
}

export type SimilarResponse<Stats> = {
  success: boolean
  discipline: 'batting' | 'bowling'
  minBalls: number
  season: number | null
  cohort: number
  count: number
  player: { id: number; name: string }
  data: SimilarRow<Stats>[]
}

export type PartnershipBatter = { id: number; name: string }

export type PartnershipRow = {
  matchId: number
  inning: number
  runs: number
  balls: number
  runRate: number
  season: number
  wicketNo: number
  endedByWicket: boolean
  team: string
  opponent: string
  batters: PartnershipBatter[]
}

export type PartnershipListResponse = {
  success: boolean
  page: number
  pageSize: number
  total: number
  totalPages: number
  minRuns: number
  season: number | null
  data: PartnershipRow[]
}
export type TeamOverviewRow = {
  id: number
  name: string
  shortName: string
  matches: number
  wins: number
  seasons: number[]
  titles: number[]
}

export type TeamSeasonRow = {
  season: number
  played: number
  won: number
  lost: number
  noResult: number
  winPct: number
}

export type TeamHeadToHeadRow = {
  id: number
  name: string
  shortName: string
  played: number
  won: number
  lost: number
  noResult: number
}

export type TeamVenueRow = { name: string; matches: number }

export type TeamLeaderBatting = BattingStats & { id: number; name: string }
export type TeamLeaderBowling = BowlingStats & { id: number; name: string }

export type TeamProfile = {
  id: number
  name: string
  shortName: string
  record: {
    played: number
    won: number
    lost: number
    noResult: number
    winPct: number
  }
  firstSeason: number
  lastSeason: number
  titles: number[]
  seasons: TeamSeasonRow[]
  headToHead: TeamHeadToHeadRow[]
  venues: TeamVenueRow[]
  battingLeaders: TeamLeaderBatting[]
  bowlingLeaders: TeamLeaderBowling[]
}

export type TeamListResponse = {
  success: boolean
  count: number
  data: TeamOverviewRow[]
}

export type TeamProfileResponse = {
  success: boolean
  data: TeamProfile
}

export type ChaseBucket = {
  label: string
  situations: number
  winPct: number
}

export type SteepestChase = {
  matchId: number
  season: number
  team: { id: number; name: string; shortName: string }
  opponent: { id: number; name: string; shortName: string }
  peakRequiredRate: number
  wicketsInHand: number
  ballsLeft: number
}

export type ChaseSummary = {
  season: number | null
  chases: number
  situations: number
  winPct: number
  byRequiredRate: ChaseBucket[]
  byWickets: ChaseBucket[]
  steepest: SteepestChase[]
}

export type ChaseSummaryResponse = {
  success: boolean
  data: ChaseSummary
}

export type RecordTeamTotal = {
  matchId: number
  season: number
  team: string
  opponent: string
  venue: string
  runs: number
  wickets: number
}

export type RecordHighestScore = {
  matchId: number
  season: number
  player: { id: number; name: string }
  team: string
  opponent: string
  runs: number
  balls: number
  notOut: boolean
}

export type RecordBestBowling = {
  matchId: number
  season: number
  player: { id: number; name: string }
  team: string
  opponent: string
  wickets: number
  runs: number
  balls: number
}

export type RecordWinByRuns = {
  matchId: number
  season: number
  winner: string
  loser: string
  winnerRuns: number
  loserRuns: number
  margin: number
}

export type RecordWinByWickets = {
  matchId: number
  season: number
  winner: string
  loser: string
  wickets: number
  balls: number
}

export type RecordBattingMilestone = {
  player: { id: number; name: string }
  centuries: number
  fifties: number
}

export type RecordBowlingMilestone = {
  player: { id: number; name: string }
  fiveWicketHauls: number
  fourWicketHauls: number
}

export type RecordHatTricks = {
  player: { id: number; name: string }
  count: number
}

export type RecordsData = {
  highestTotals: RecordTeamTotal[]
  lowestTotals: RecordTeamTotal[]
  highestScores: RecordHighestScore[]
  bestBowling: RecordBestBowling[]
  biggestWinsByRuns: RecordWinByRuns[]
  biggestWinsByWickets: RecordWinByWickets[]
  mostHundreds: RecordBattingMilestone[]
  mostFifties: RecordBattingMilestone[]
  mostFiveWicketHauls: RecordBowlingMilestone[]
  mostFourWicketHauls: RecordBowlingMilestone[]
  hatTricks: RecordHatTricks[]
}

export type RecordsResponse = {
  success: boolean
  data: RecordsData
}

export type SeasonFinalSummary = {
  season: number
  champion: { id: number; name: string; shortName: string }
  runnerUp: { id: number; name: string; shortName: string }
  finalDate: string
  venue: string
  margin: number
  marginType: 'runs' | 'wickets'
}

export type SeasonsResponse = {
  success: boolean
  count: number
  data: SeasonSummary[]
}

export type MatchResultType = 'win' | 'tie' | 'no result'

export type MatchListItem = {
  id: number
  date: string
  season: number
  venue: string
  team1: TeamSummary
  team2: TeamSummary
  result: string
  resultType: MatchResultType
}

export type MatchListResponse = {
  success: boolean
  page: number
  pageSize: number
  total: number
  totalPages: number
  data: MatchListItem[]
}

export type MatchOver = {
  over: number
  runs: number
  wickets: number
  cumRuns: number
  cumWickets: number
}

export type MatchBall = {
  id: number
  over: number
  ballInOver: number
  batter: string
  bowler: string
  batRuns: number
  totalRuns: number
  extras: number
  isLegal: boolean
  isWide: boolean
  isNoBall: boolean
  isWicket: boolean
  wicketKind: string | null
  cumRuns: number
  cumWickets: number
}

export type MatchInnings = {
  inning: number
  isSuperOver: boolean
  label: string
  team: TeamSummary
  runs: number
  wickets: number
  legalBalls: number
  overs: MatchOver[]
  deliveries: MatchBall[]
}

export type MatchDetail = {
  id: number
  date: string
  season: number
  venue: VenueSummary
  team1: TeamSummary
  team2: TeamSummary
  toss: { winner: TeamSummary; decision: string | null } | null
  resultType: MatchResultType
  result: string
  winner: TeamSummary | null
  superOverCount: number
  innings: MatchInnings[]
}

export type MatchDetailResponse = {
  success: boolean
  data: MatchDetail
}