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
export type BowlingMetric = 'wickets' | 'economy' | 'average' | 'dotPct'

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
  /** Default qualification. Without it, 3 balls and one six tops the chart. */
  minBalls: number
  minOuts?: number
  minWickets?: number
  pick: (stats: Stats) => number
}

const BATTING_METRICS: Record<BattingMetric, MetricConfig<BattingStats>> = {
  runs: { direction: 'desc', minBalls: 100, pick: (s) => s.runs },
  sr: { direction: 'desc', minBalls: 300, pick: (s) => s.sr },
  avg: { direction: 'desc', minBalls: 100, minOuts: 15, pick: (s) => s.avg },
  fours: { direction: 'desc', minBalls: 100, pick: (s) => s.fours },
  sixes: { direction: 'desc', minBalls: 100, pick: (s) => s.sixes },
}

const BOWLING_METRICS: Record<BowlingMetric, MetricConfig<BowlingStats>> = {
  wickets: { direction: 'desc', minBalls: 300, pick: (s) => s.wickets },
  economy: { direction: 'asc', minBalls: 300, pick: (s) => s.economy },
  average: { direction: 'asc', minBalls: 300, minWickets: 15, pick: (s) => s.average },
  dotPct: { direction: 'desc', minBalls: 300, pick: (s) => s.dotPct },
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.trunc(value)))
}

function finish<Stats>(
  entries: { id: number; name: string; stats: Stats; value: number }[],
  direction: 'asc' | 'desc',
  ballsOf: (stats: Stats) => number,
  limit: number,
): LeaderboardEntry<Stats>[] {
  entries.sort((a, b) => {
    const diff = direction === 'desc' ? b.value - a.value : a.value - b.value
    // Tie-break on volume: the player who did it over more balls ranks higher.
    return diff !== 0 ? diff : ballsOf(b.stats) - ballsOf(a.stats)
  })

  return entries.slice(0, limit).map((entry, index) => ({ rank: index + 1, ...entry }))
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
  const minOuts = Math.max(0, options.minOuts ?? config.minOuts ?? 0)

  const rows = await prisma.$queryRaw<(BattingRow & {id:number ; name: string })[]>(Prisma.sql`
    SELECT
      p.id AS "id",
      p.name AS "name",
      COUNT(DISTINCT d."matchId")::int AS "matches",
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
      COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
      COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN venues v ON v.id = d."venueId"
    JOIN teams opp ON opp.id = d."bowlingTeamId"
    JOIN players bp ON bp.id = d."bowlerId"
    WHERE TRUE
    ${filterSql(filter)}
    GROUP BY p.id, p.name
  `)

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
  const minWickets = Math.max(0, options.minWickets ?? config.minWickets ?? 0)

  const rows = await prisma.$queryRaw<(BowlingRow & { id:number ;name: string })[]>(Prisma.sql`
    SELECT
      bp.id AS "id",
      bp.name AS "name",
      COUNT(DISTINCT d."matchId")::int AS "matches",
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
    JOIN players bp ON bp.id = d."bowlerId"
    JOIN venues v ON v.id = d."venueId"
    JOIN teams opp ON opp.id = d."battingTeamId"
    WHERE TRUE
    ${filterSql(filter)}
    GROUP BY bp.id, bp.name
  `)

    const entries = rows.flatMap((row) => {
    const { id, name, ...counts } = row
    const stats = toBowlingStats(counts)

    if (stats.balls < minBalls || stats.wickets < minWickets) return []
    return [{ id, name, stats, value: config.pick(stats) }]
  })
  
  return finish(entries, config.direction, (s) => s.balls, limit)
}
