import {
  getBattingStats,
  getBowlingStats,
  type BattingStats,
  type BowlingStats,
  type StatsFilter,
} from './metrics.js'

import {getPlayerMilestones, type PlayerMilestones} from './milestones.js'
export type Leader = 'a' | 'b' | 'tie'

export type Comparison<Stats> = {
  a: { name: string; stats: Stats }
  b: { name: string; stats: Stats }
  leaders: Record<string, Leader>
}

export type CompareBattingStats = BattingStats & {
  centuries: number
  fifties: number
}

export type CompareBowlingStats = BowlingStats & {
  fiveWicketHauls: number
  fourWicketHauls: number
}

type MetricSpec<T> = {
  key: keyof T & string
  better: 'higher' | 'lower'
}

/**
 * Only metrics where "more" or "less" is unambiguously better get a
 * winner. Matches, balls and outs stay as context in the stats object.
 */
const BATTING_SCORED: MetricSpec<CompareBattingStats>[] = [
  { key: 'runs', better: 'higher' },
  { key: 'sr', better: 'higher' },
  { key: 'avg', better: 'higher' },
  { key: 'fours', better: 'higher' },
  { key: 'sixes', better: 'higher' },
  { key: 'centuries', better: 'higher' },
  { key: 'fifties', better: 'higher' },
  { key: 'dotPct', better: 'lower' },
]

const BOWLING_SCORED: MetricSpec<CompareBowlingStats>[] = [
  { key: 'wickets', better: 'higher' },
  { key: 'economy', better: 'lower' },
  { key: 'average', better: 'lower' },
  { key: 'strikeRate', better: 'lower' },
  { key: 'fourWicketHauls', better: 'higher' },
  { key: 'fiveWicketHauls', better: 'higher' },
  { key: 'dotPct', better: 'higher' },
]

function scoreLeaders<T>(a: T, b: T, metrics: MetricSpec<T>[]): Record<string, Leader> {
  const leaders: Record<string, Leader> = {}

  for (const metric of metrics) {
    const av = Number(a[metric.key])
    const bv = Number(b[metric.key])

    if (av === bv) {
      leaders[metric.key] = 'tie'
    } else if (metric.better === 'higher') {
      leaders[metric.key] = av > bv ? 'a' : 'b'
    } else {
      leaders[metric.key] = av < bv ? 'a' : 'b'
    }
  }

  return leaders
}

export type PlayerRef = { id: number; name: string }

export async function compareBatting(
  a: PlayerRef,
  b: PlayerRef,
  filter: StatsFilter = {},
): Promise<Comparison<CompareBattingStats>> {
  const [aStats, bStats, aMilestones, bMilestones] = await Promise.all([
    getBattingStats(a.id, filter),
    getBattingStats(b.id, filter),
    getPlayerMilestones(a.id, filter.season),
    getPlayerMilestones(b.id, filter.season),
  ])

  const aFull: CompareBattingStats = {
    ...aStats,
    centuries: aMilestones.centuries,
    fifties: aMilestones.fifties,
  }
  const bFull: CompareBattingStats = {
    ...bStats,
    centuries: bMilestones.centuries,
    fifties: bMilestones.fifties,
  }


  return {
    a: { name: a.name, stats: aFull},
    b: { name: b.name, stats: bFull },
    leaders: scoreLeaders(aFull, bFull, BATTING_SCORED),
  }
}

export async function compareBowling(
  a: PlayerRef,
  b: PlayerRef,
  filter: StatsFilter = {},
): Promise<Comparison<CompareBowlingStats>> {
  const [aStats, bStats, aMilestones, bMilestones] = await Promise.all([
    getBowlingStats(a.id, filter),
    getBowlingStats(b.id, filter),
    getPlayerMilestones(a.id, filter.season),
    getPlayerMilestones(b.id, filter.season),
  ])

  const aFull: CompareBowlingStats = {
    ...aStats,
    fiveWicketHauls: aMilestones.fiveWicketHauls,
    fourWicketHauls: aMilestones.fourWicketHauls,
  }
  const bFull: CompareBowlingStats = {
    ...bStats,
    fiveWicketHauls: bMilestones.fiveWicketHauls,
    fourWicketHauls: bMilestones.fourWicketHauls,
  }

  return {
    a: { name: a.name, stats: aFull },
    b: { name: b.name, stats: bFull },
    leaders: scoreLeaders(aFull, bFull, BOWLING_SCORED),
  }
}