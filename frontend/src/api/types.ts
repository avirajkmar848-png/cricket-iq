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
  dotPct: number
}

export type BattingMetric = 'runs' | 'sr' | 'avg' | 'fours' | 'sixes'
export type BowlingMetric = 'wickets' | 'economy' | 'average' | 'dotPct'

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

export type PlayerSummary = {
  id: number
  name: string
  country: string | null
  role: string | null
  battingHand: 'RIGHT' | 'LEFT' | 'UNKNOWN'
  bowlingType: 'PACE' | 'SPIN' | 'UNKNOWN'
  isWicketkeeper: boolean
}

export type PlayerProfileResponse = {
  success: boolean
  data: {
    player: PlayerSummary
    batting: BattingStats | null
    bowling: BowlingStats | null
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
  stats: Stats
}

export type CompareResponse<Stats> = {
  success: boolean
  discipline: 'batting' | 'bowling'
  a: ComparisonSide<Stats>
  b: ComparisonSide<Stats>
  leaders: Partial<Record<string, Leader>>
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