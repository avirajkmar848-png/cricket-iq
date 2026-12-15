import {
  getBattingStats,
  getBowlingStats,
  type BattingStats,
  type BowlingStats,
  type StatsFilter,
} from './metrics.js'

export type Leader = 'a' | 'b' | 'tie'

export type Comparison<Stats> = {
  a: { name: string; stats: Stats }
  b: { name: string; stats: Stats }
  leaders: Record<string, Leader>
}

type MetricSpec<T> = {
  key: keyof T & string
  better: 'higher' | 'lower'
}

/**
 * Only metrics where "more" or "less" is unambiguously better get a
 * winner. Matches, balls and outs stay as context in the stats object.
 */
const BATTING_SCORED: MetricSpec<BattingStats>[] = [
  { key: 'runs', better: 'higher' },
  { key: 'sr', better: 'higher' },
  { key: 'avg', better: 'higher' },
  { key: 'fours', better: 'higher' },
  { key: 'sixes', better: 'higher' },
  { key: 'dotPct', better: 'lower' },
]

const BOWLING_SCORED: MetricSpec<BowlingStats>[] = [
  { key: 'wickets', better: 'higher' },
  { key: 'economy', better: 'lower' },
  { key: 'average', better: 'lower' },
  { key: 'strikeRate', better: 'lower' },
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

export async function compareBatting(
  aName: string,
  bName: string,
  filter: StatsFilter = {},
): Promise<Comparison<BattingStats>> {
  const [a, b] = await Promise.all([
    getBattingStats(aName, filter),
    getBattingStats(bName, filter),
  ])

  return {
    a: { name: aName, stats: a },
    b: { name: bName, stats: b },
    leaders: scoreLeaders(a, b, BATTING_SCORED),
  }
}

export async function compareBowling(
  aName: string,
  bName: string,
  filter: StatsFilter = {},
): Promise<Comparison<BowlingStats>> {
  const [a, b] = await Promise.all([
    getBowlingStats(aName, filter),
    getBowlingStats(bName, filter),
  ])

  return {
    a: { name: aName, stats: a },
    b: { name: bName, stats: b },
    leaders: scoreLeaders(a, b, BOWLING_SCORED),
  }
}
