import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { round, type Phase } from './metrics.js'

export type MatchupFilter = {
  season?: number
  phase?: Phase
}

export type MatchupOptions = {
  minBalls?: number
  limit?: number
}

export type DismissalCount = {
  kind: string
  count: number
}

export type BatterVsBowlerRow = {
  bowlerId: number
  bowler: string
  bowlingType: string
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

type RawBatterVsBowler = {
  bowlerId: number
  bowler: string
  bowlingType: string
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
}

type RawBowlerVsBatter = {
  batterId: number
  batter: string
  balls: number
  runs: number
  wickets: number
  dots: number
}

type RawTotals = {
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
}

/**
 * Run outs, retired out/hurt, obstructing the field and timed out are
 * never charged to the bowler, so they must not count as a "loss"
 * in a batter-vs-bowler head-to-head.
 */
const NOT_BOWLER_CREDITED = Prisma.sql`(
  'run out',
  'retired out',
  'retired hurt',
  'obstructing the field',
  'timed out'
)`

function filterSql(filter: MatchupFilter): Prisma.Sql {
  const season = filter.season ?? null
  const phase = filter.phase ?? null

  return Prisma.sql`
    AND (${season}::int IS NULL OR d."season" = ${season}::int)
    AND (${phase}::text IS NULL OR d."phase"::text = ${phase}::text)
    AND (${phase}::text = 'SUPEROVER' OR NOT d."isSuperOver")
  `
}

function normalize(options: MatchupOptions) {
  const minBalls = Math.max(0, Math.trunc(options.minBalls ?? 1))
  const limit = Math.min(200, Math.max(1, Math.trunc(options.limit ?? 25)))
  return { minBalls, limit }
}

export async function getBatterVsBowlers(
  batterName: string,
  filter: MatchupFilter = {},
  options: MatchupOptions = {},
): Promise<BatterVsBowlerRow[]> {
  const { minBalls, limit } = normalize(options)

  const rows = await prisma.$queryRaw<RawBatterVsBowler[]>(Prisma.sql`
    SELECT
    bp.id AS "bowlerId",
      bp.name AS "bowler",
      bp."bowlingType"::text AS "bowlingType",
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (
        WHERE d."isBatterOut"
          AND (d."wicketKind" IS NULL OR d."wicketKind" NOT IN ${NOT_BOWLER_CREDITED})
      )::int AS "outs",
      COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
      COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN players bp ON bp.id = d."bowlerId"
    WHERE p.name = ${batterName}
    ${filterSql(filter)}
    GROUP BY bp.id, bp.name, bp."bowlingType"
    HAVING COUNT(*) FILTER (WHERE d."isLegal") >= ${minBalls}::int
    ORDER BY "balls" DESC, "runs" DESC
    LIMIT ${limit}::int
  `)

  return rows.map((row) => ({
    bowlerId: row.bowlerId,
    bowler: row.bowler,
    bowlingType: row.bowlingType,
    balls: row.balls,
    runs: row.runs,
    outs: row.outs,
    fours: row.fours,
    sixes: row.sixes,
    dots: row.dots,
    sr: row.balls ? round((row.runs / row.balls) * 100) : 0,
    avg: row.outs ? round(row.runs / row.outs) : null,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
  }))
}

export async function getBowlerVsBatters(
  bowlerName: string,
  filter: MatchupFilter = {},
  options: MatchupOptions = {},
): Promise<BowlerVsBatterRow[]> {
  const { minBalls, limit } = normalize(options)

  const rows = await prisma.$queryRaw<RawBowlerVsBatter[]>(Prisma.sql`
    SELECT
      p.id AS "batterId",
      p.name AS "batter",
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."totalRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (
        WHERE d."isWicket"
          AND d."wicketKind" IS NOT NULL
          AND d."wicketKind" NOT IN ${NOT_BOWLER_CREDITED}
      )::int AS "wickets",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."totalRuns" = 0)::int AS "dots"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN players bp ON bp.id = d."bowlerId"
    WHERE bp.name = ${bowlerName}
    ${filterSql(filter)}
    GROUP BY p.id, p.name
    HAVING COUNT(*) FILTER (WHERE d."isLegal") >= ${minBalls}::int
    ORDER BY "balls" DESC, "wickets" DESC
    LIMIT ${limit}::int
  `)

  return rows.map((row) => ({
    batterId: row.batterId,
    batter: row.batter,
    balls: row.balls,
    runs: row.runs,
    wickets: row.wickets,
    dots: row.dots,
    economy: row.balls ? round(row.runs / (row.balls / 6)) : 0,
    average: row.wickets ? round(row.runs / row.wickets) : null,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
  }))
}

export async function getHeadToHead(
  batterName: string,
  bowlerName: string,
  filter: MatchupFilter = {},
): Promise<HeadToHead> {
  const totals = await prisma.$queryRaw<RawTotals[]>(Prisma.sql`
    SELECT
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (
        WHERE d."isBatterOut"
          AND (d."wicketKind" IS NULL OR d."wicketKind" NOT IN ${NOT_BOWLER_CREDITED})
      )::int AS "outs",
      COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
      COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN players bp ON bp.id = d."bowlerId"
    WHERE p.name = ${batterName}
      AND bp.name = ${bowlerName}
    ${filterSql(filter)}
  `)

  const row = totals[0] ?? { balls: 0, runs: 0, outs: 0, fours: 0, sixes: 0, dots: 0 }

  const dismissalRows = await prisma.$queryRaw<DismissalCount[]>(Prisma.sql`
    SELECT
      d."wicketKind" AS "kind",
      COUNT(*)::int AS "count"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN players bp ON bp.id = d."bowlerId"
    WHERE p.name = ${batterName}
      AND bp.name = ${bowlerName}
            AND d."isBatterOut"
      AND d."wicketKind" IS NOT NULL
      AND d."wicketKind" NOT IN ${NOT_BOWLER_CREDITED}
    ${filterSql(filter)}
    GROUP BY d."wicketKind"
    ORDER BY "count" DESC, "kind" ASC
  `)

  return {
    batter: batterName,
    bowler: bowlerName,
    balls: row.balls,
    runs: row.runs,
    outs: row.outs,
    fours: row.fours,
    sixes: row.sixes,
    dots: row.dots,
    sr: row.balls ? round((row.runs / row.balls) * 100) : 0,
    avg: row.outs ? round(row.runs / row.outs) : null,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
    dismissals: dismissalRows,
  }
}
