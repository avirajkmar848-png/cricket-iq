import { prisma } from '../lib/prisma.js'

export type Phase = 'POWERPLAY' | 'MIDDLE' | 'DEATH' | 'SUPEROVER'
export type BowlingType = 'PACE' | 'SPIN' | 'UNKNOWN'

export type StatsFilter = {
  season?: number
  phase?: Phase
  venue?: string
  opponent?: string
  bowlingType?: BowlingType
}

export type BattingRow = {
  matches: number
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
}

export type BattingStats = BattingRow & {
  sr: number
  avg: number
  dotPct: number
}

export type BowlingRow = {
  matches: number
  balls: number
  runs: number
  wickets: number
  dots: number
}

export type BowlingStats = BowlingRow & {
  economy: number
  average: number
  strikeRate: number
  dotPct: number
}

export function round(value: number) {
  return Math.round(value * 100) / 100
}

/**
 * The single place where raw batting counts become cricket rates.
 * Every caller (profile, splits, leaderboards) goes through this,
 * so the formulas can never drift apart.
 */
export function toBattingStats(row: BattingRow): BattingStats {
  return {
    ...row,
    sr: row.balls ? round((row.runs / row.balls) * 100) : 0,
    avg: row.outs ? round(row.runs / row.outs) : row.runs,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
  }
}

export function toBowlingStats(row: BowlingRow): BowlingStats {
  return {
    ...row,
    economy: row.balls ? round(row.runs / (row.balls / 6)) : 0,
        average: row.wickets ? round(row.runs / row.wickets) : 0,
    strikeRate: row.wickets ? round(row.balls / row.wickets) : 0,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
  }
}

export async function getBattingStats(
  playerId: number,
  filter: StatsFilter = {},
): Promise<BattingStats> {
  const season = filter.season ?? null
  const phase = filter.phase ?? null
  const venue = filter.venue ?? null
  const opponent = filter.opponent ?? null
  const bowlingType = filter.bowlingType ?? null

  const rows = await prisma.$queryRaw<BattingRow[]>`
    SELECT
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
    WHERE d."batterId" = ${playerId}
      AND (${season}::int IS NULL OR d."season" = ${season}::int)
      AND (${phase}::text IS NULL OR d."phase"::text = ${phase}::text)
      AND (${phase}::text = 'SUPEROVER' OR NOT d."isSuperOver")
      AND (${venue}::text IS NULL OR v.name = ${venue}::text)
      AND (${opponent}::text IS NULL OR opp.name = ${opponent}::text)
      AND (${bowlingType}::text IS NULL OR bp."bowlingType"::text = ${bowlingType}::text)
  `

  const row = rows[0]
  if (!row || row.matches === 0) {
    throw new Error(`No batting data found for "${playerId}"`)
  }

  return toBattingStats(row)
}



export async function getBowlingStats(
  playerId: number,
  filter: StatsFilter = {},
): Promise<BowlingStats> {
  const season = filter.season ?? null
  const phase = filter.phase ?? null
  const venue = filter.venue ?? null
  const opponent = filter.opponent ?? null
  const bowlingType = filter.bowlingType ?? null

  const rows = await prisma.$queryRaw<BowlingRow[]>`
    SELECT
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
    JOIN players p ON p.id = d."bowlerId"
    JOIN venues v ON v.id = d."venueId"
    JOIN teams opp ON opp.id = d."battingTeamId"
       WHERE d."bowlerId" = ${playerId}
      AND (${season}::int IS NULL OR d."season" = ${season}::int)
      AND (${phase}::text IS NULL OR d."phase"::text = ${phase}::text)
      AND (${phase}::text = 'SUPEROVER' OR NOT d."isSuperOver")
      AND (${venue}::text IS NULL OR v.name = ${venue}::text)
      AND (${opponent}::text IS NULL OR opp.name = ${opponent}::text)
      AND (${bowlingType}::text IS NULL OR p."bowlingType"::text = ${bowlingType}::text)
  `

  const row = rows[0]
  if (!row || row.matches === 0) {
    throw new Error(`No bowling data found for "${playerId}"`)
  }

  return toBowlingStats(row)
}