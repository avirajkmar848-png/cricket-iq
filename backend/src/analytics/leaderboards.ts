import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { filterSql } from './filters.js'
import {
  toBattingStats,
  toBowlingStats,
  type BattingRow,
  type BattingStats,
  type BowlingRow,
  type BowlingStats,
  type StatsFilter,
} from './metrics.js'

export type BattingMetric = 'runs' | 'sr' | 'avg' | 'fours' | 'sixes'
export type BowlingMetric = 'wickets' | 'economy' | 'average' | 'dotPct'|'strikeRate'

export type LeaderboardOptions = {
  limit?: number
  minBalls?: number
  minOuts?: number
  minWickets?: number
}

export type LeaderboardEntry<Stats> = {
  id: number
  rank: number
  name: string
  value: number
  stats: Stats
}

type MetricConfig<Stats> = {
  direction: 'asc' | 'desc'
  /** Server-side default; 0 means no minimum. Callers can override it. */
  minBalls: number
  pick: (stats: Stats) => number
  /** Sort key when it differs from the displayed value (0 wickets = no rate). */
  rank?: (stats: Stats) => number
}

const BATTING_METRICS: Record<BattingMetric, MetricConfig<BattingStats>> = {
  runs: { direction: 'desc', minBalls: 0, pick: (s) => s.runs },
  sr: { direction: 'desc', minBalls: 0, pick: (s) => s.sr },
  avg: { direction: 'desc', minBalls: 0, pick: (s) => s.avg },
  fours: { direction: 'desc', minBalls: 0, pick: (s) => s.fours },
  sixes: { direction: 'desc', minBalls: 0, pick: (s) => s.sixes },
}

const BOWLING_METRICS: Record<BowlingMetric, MetricConfig<BowlingStats>> = {
  wickets: { direction: 'desc', minBalls: 0, pick: (s) => s.wickets },
  economy: { direction: 'asc', minBalls: 0, pick: (s) => s.economy },
  average: {
    direction: 'asc',
    minBalls: 0,
    pick: (s) => s.average,
    // 0 wickets is "no average", not a perfect 0.00: rank it last.
    rank: (s) => (s.wickets ? s.average : Number.POSITIVE_INFINITY),
  },
  strikeRate: {
    direction: 'asc',
    minBalls: 0,
    pick: (s) => s.strikeRate,
    // 0 wickets is "no rate", not a perfect rate: rank it last, never first.
    rank: (s) => (s.wickets ? s.strikeRate : Number.POSITIVE_INFINITY),
  },
  dotPct: { direction: 'desc', minBalls: 0, pick: (s) => s.dotPct },
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.trunc(value)))
}


 function finish<Stats>(
  entries: { id: number; name: string; stats: Stats; value: number }[],
  direction: 'asc' | 'desc',
  ballsOf: (stats: Stats) => number,
  limit: number,
  rankOf: (stats: Stats, value: number) => number = (_stats, value) => value,
): LeaderboardEntry<Stats>[] {
  entries.sort((a, b) => {
    const aRank = rankOf(a.stats, a.value)
    const bRank = rankOf(b.stats, b.value)

    // Equal keys must fall through to the tie-break: Infinity - Infinity is NaN.
    if (aRank !== bRank) {
      return direction === 'desc' ? bRank - aRank : aRank - bRank
    }
    // Tie-break on volume: the player who did it over more balls ranks higher.
    return ballsOf(b.stats) - ballsOf(a.stats)
  })

  return entries.slice(0, limit).map((entry, index) => ({ rank: index + 1, ...entry }))
}

export type BattingTotals = BattingRow & { id: number; name: string }
export type BowlingTotals = BowlingRow & { id: number; name: string }

export type ScatterEntry<Stats> = {
  id: number
  name: string
  stats: Stats
}

export type BattingScatterOptions = { minBalls?: number; minOuts?: number }
export type BowlingScatterOptions = { minBalls?: number; minWickets?: number }

export async function getBattingTotals(filter: StatsFilter): Promise<BattingTotals[]> {
  return prisma.$queryRaw<BattingTotals[]>(Prisma.sql`
    WITH per_match AS (
      SELECT
        d."batterId" AS "playerId",
        d."matchId",
        COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
        COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
        COUNT(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
        COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
        COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
      FROM deliveries d
      JOIN venues v ON v.id = d."venueId"
      JOIN teams opp ON opp.id = d."bowlingTeamId"
      JOIN players bp ON bp.id = d."bowlerId"
      WHERE TRUE
      ${filterSql(filter)}
      GROUP BY d."batterId", d."matchId"
    )
    SELECT
      p.id AS "id",
      p.name AS "name",
      COUNT(*)::int AS "matches",
      SUM(m."balls")::int AS "balls",
      SUM(m."runs")::int AS "runs",
      SUM(m."outs")::int AS "outs",
      SUM(m."fours")::int AS "fours",
      SUM(m."sixes")::int AS "sixes",
      SUM(m."dots")::int AS "dots"
    FROM per_match m
    JOIN players p ON p.id = m."playerId"
    GROUP BY p.id, p.name
  `)
}

export async function getBowlingTotals(filter: StatsFilter): Promise<BowlingTotals[]> {
  return prisma.$queryRaw<BowlingTotals[]>(Prisma.sql`
    WITH per_match AS (
      SELECT
        d."bowlerId" AS "playerId",
        d."matchId",
        COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
        COALESCE(SUM(d."totalRuns"), 0)::int AS "runs",
        COUNT(*) FILTER (
          WHERE d."isWicket"
            AND d."wicketKind" IS NOT NULL
            AND d."wicketKind" NOT IN (
              'run out',
              'retired out',
              'retired hurt',
              'obstructing the field',
              'timed out'
            )
        )::int AS "wickets",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."totalRuns" = 0)::int AS "dots"
      FROM deliveries d
      JOIN venues v ON v.id = d."venueId"
      JOIN teams opp ON opp.id = d."battingTeamId"
      JOIN players bp ON bp.id = d."bowlerId"
      WHERE TRUE
      ${filterSql(filter)}
      GROUP BY d."bowlerId", d."matchId"
    )
    SELECT
      p.id AS "id",
      p.name AS "name",
      COUNT(*)::int AS "matches",
      SUM(m."balls")::int AS "balls",
      SUM(m."runs")::int AS "runs",
      SUM(m."wickets")::int AS "wickets",
      SUM(m."dots")::int AS "dots"
    FROM per_match m
    JOIN players p ON p.id = m."playerId"
    GROUP BY p.id, p.name
  `)
}

export async function getBattingLeaderboard(
  metric: BattingMetric,
  filter: StatsFilter = {},
  options: LeaderboardOptions = {},
): Promise<LeaderboardEntry<BattingStats>[]> {
  const config = BATTING_METRICS[metric]
  if (!config) throw new Error(`Unknown batting metric: ${metric}`)

  const limit = clamp(options.limit ?? 10, 1, 100)
  const minBalls = Math.max(0, options.minBalls ?? config.minBalls)
  const minOuts = Math.max(0, options.minOuts ?? 0)

  const rows = await getBattingTotals(filter)
  const entries = rows.flatMap((row) => {
    const { id, name, ...counts } = row
    const stats = toBattingStats(counts)

    if (stats.balls < minBalls || stats.outs < minOuts) return []
    return [{ id, name, stats, value: config.pick(stats) }]
  })

  return finish(entries, config.direction, (s) => s.balls, limit)
}

export async function getBowlingLeaderboard(
  metric: BowlingMetric,
  filter: StatsFilter = {},
  options: LeaderboardOptions = {},
): Promise<LeaderboardEntry<BowlingStats>[]> {
  const config = BOWLING_METRICS[metric]
  if (!config) throw new Error(`Unknown bowling metric: ${metric}`)

  const limit = clamp(options.limit ?? 10, 1, 100)
  const minBalls = Math.max(0, options.minBalls ?? config.minBalls)
  const minWickets = Math.max(0, options.minWickets ?? 0)

  const rows = await getBowlingTotals(filter)
  const entries = rows.flatMap((row) => {
    const { id, name, ...counts } = row
    const stats = toBowlingStats(counts)

    if (stats.balls < minBalls || stats.wickets < minWickets) return []
    return [{ id, name, stats, value: config.pick(stats) }]
  })

  return finish(entries, config.direction, (s) => s.balls, limit, config.rank)
}

/** Every qualified batter for the filter — the scatter plot's pool. */
export async function getBattingScatter(
  filter: StatsFilter = {},
  options: BattingScatterOptions = {},
): Promise<ScatterEntry<BattingStats>[]> {
  const minBalls = Math.max(0, options.minBalls ?? 0)
  const minOuts = Math.max(0, options.minOuts ?? 0)

  const rows = await getBattingTotals(filter)
  return rows.flatMap((row) => {
    const { id, name, ...counts } = row
    const stats = toBattingStats(counts)

    if (stats.balls < minBalls || stats.outs < minOuts) return []
    return [{ id, name, stats }]
  })
}

/** Every qualified bowler for the filter — the scatter plot's pool. */
export async function getBowlingScatter(
  filter: StatsFilter = {},
  options: BowlingScatterOptions = {},
): Promise<ScatterEntry<BowlingStats>[]> {
  const minBalls = Math.max(0, options.minBalls ?? 0)
  const minWickets = Math.max(0, options.minWickets ?? 0)

  const rows = await getBowlingTotals(filter)
  return rows.flatMap((row) => {
    const { id, name, ...counts } = row
    const stats = toBowlingStats(counts)

    if (stats.balls < minBalls || stats.wickets < minWickets) return []
    return [{ id, name, stats }]
  })
}