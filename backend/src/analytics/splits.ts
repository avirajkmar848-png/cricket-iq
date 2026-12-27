import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import {
  round,
  type BattingStats,
  type BowlingStats,
  type BowlingType,
} from './metrics.js'

export type BattingDimension =
  | 'phase'
  | 'opponent'
  | 'venue'
  | 'bowlingType'
  | 'bowlerStyle'

export type BowlingDimension =
  | 'phase'
  | 'opponent'
  | 'venue'
  | 'bowlingType'
  | 'batterHand'

export type SplitDimension = BattingDimension | BowlingDimension

export type SplitFilter = {
  season?: number
  venue?: string
  opponent?: string
  bowlingType?: BowlingType
}

export type BattingSplitRow = BattingStats & { label: string }
export type BowlingSplitRow = BowlingStats & { label: string }

type BattingSplitRaw = {
  label: string
  matches: number
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
}

type BowlingSplitRaw = {
  label: string
  matches: number
  balls: number
  runs: number
  wickets: number
  dots: number
  strikeRate: number
}

const PHASE_ORDER = ['POWERPLAY', 'MIDDLE', 'DEATH', 'SUPEROVER'] as const

function phaseRank(label: string) {
  const index = PHASE_ORDER.indexOf(label as (typeof PHASE_ORDER)[number])
  return index === -1 ? PHASE_ORDER.length : index
}

/**
 * The grouped column. This is a fixed whitelist, never user input,
 * so it is safe to interpolate as SQL.
 */
function labelSql(dimension: SplitDimension): Prisma.Sql {
  switch (dimension) {
    case 'phase':
      return Prisma.sql`d."phase"::text`
    case 'opponent':
      return Prisma.sql`opp.name`
    case 'venue':
      return Prisma.sql`v.name`
    case 'bowlingType':
      return Prisma.sql`bp."bowlingType"::text`
    case 'bowlerStyle':
      // 28 tail-end bowlers have no recorded style. COALESCE keeps their
      // 919 balls visible as "Unclassified" instead of silently dropping
      // them, so the split totals still reconcile with the career total.
      return Prisma.sql`COALESCE(bp."bowlingStyle", 'Unclassified')`
    case 'batterHand':
      // Raw enum values are RIGHT/LEFT; a chart axis should not read
      // like a database column.
      return Prisma.sql`CASE p."battingHand"
                          WHEN 'RIGHT' THEN 'Right-hand bat'
                          WHEN 'LEFT'  THEN 'Left-hand bat'
                          ELSE 'Unknown hand'
                        END`
    default:
      throw new Error(`Unknown split dimension: ${dimension}`)
  }
}

function sortRows<T extends { label: string }>(
  rows: T[],
  dimension: SplitDimension,
  score: (row: T) => number,
): T[] {
  if (dimension === 'phase') {
    return rows.sort((a, b) => phaseRank(a.label) - phaseRank(b.label))
  }
  return rows.sort((a, b) => score(b) - score(a) || a.label.localeCompare(b.label))
}

export async function getBattingSplit(
  playerName: string,
  dimension: BattingDimension,
  filter: SplitFilter = {},
): Promise<BattingSplitRow[]> {
  const label = labelSql(dimension)
  const season = filter.season ?? null
  const venue = filter.venue ?? null
  const opponent = filter.opponent ?? null
  const bowlingType = filter.bowlingType ?? null

  const rows = await prisma.$queryRaw<BattingSplitRaw[]>`
    SELECT
      ${label} AS "label",
      COUNT(DISTINCT d."matchId")::int AS "matches",
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
      COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
      COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
    FROM deliveries d
    JOIN players p ON p.id = d."batterId"
    JOIN players bp ON bp.id = d."bowlerId"
    JOIN venues v ON v.id = d."venueId"
    JOIN teams opp ON opp.id = d."bowlingTeamId"
    WHERE p.name = ${playerName}
    AND NOT d."isSuperOver"
      AND (${season}::int IS NULL OR d."season" = ${season}::int)
      AND (${venue}::text IS NULL OR v.name = ${venue}::text)
      AND (${opponent}::text IS NULL OR opp.name = ${opponent}::text)
      AND (${bowlingType}::text IS NULL OR bp."bowlingType"::text = ${bowlingType}::text)
    GROUP BY ${label}
  `

  return sortRows(rows, dimension, (row) => row.runs).map((row) => ({
    label: row.label,
    matches: row.matches,
    balls: row.balls,
    runs: row.runs,
    outs: row.outs,
    fours: row.fours,
    sixes: row.sixes,
    dots: row.dots,
    sr: row.balls ? round((row.runs / row.balls) * 100) : 0,
    avg: row.outs ? round(row.runs / row.outs) : row.runs,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
  }))
}

export async function getBowlingSplit(
  playerName: string,
  dimension: BowlingDimension,
  filter: SplitFilter = {},
): Promise<BowlingSplitRow[]> {
  const label = labelSql(dimension)
  const season = filter.season ?? null
  const venue = filter.venue ?? null
  const opponent = filter.opponent ?? null
  const bowlingType = filter.bowlingType ?? null

  const rows = await prisma.$queryRaw<BowlingSplitRaw[]>`
    SELECT
      ${label} AS "label",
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
    JOIN players p ON p.id = d."batterId"
    JOIN venues v ON v.id = d."venueId"
    JOIN teams opp ON opp.id = d."battingTeamId"
    WHERE bp.name = ${playerName}
    AND NOT d."isSuperOver"
      AND (${season}::int IS NULL OR d."season" = ${season}::int)
      AND (${venue}::text IS NULL OR v.name = ${venue}::text)
      AND (${opponent}::text IS NULL OR opp.name = ${opponent}::text)
      AND (${bowlingType}::text IS NULL OR bp."bowlingType"::text = ${bowlingType}::text)
    GROUP BY ${label}
  `

  return sortRows(rows, dimension, (row) => row.wickets).map((row) => ({
    label: row.label,
    matches: row.matches,
    balls: row.balls,
    runs: row.runs,
    wickets: row.wickets,
    dots: row.dots,
    economy: row.balls ? round(row.runs / (row.balls / 6)) : 0,
    average: row.wickets ? round(row.runs / row.wickets) : 0,
    dotPct: row.balls ? round((row.dots / row.balls) * 100) : 0,
    strikeRate: row.wickets ? round(row.balls / row.wickets) : 0,
  }))
}

// Convenient named wrappers.
export const getBattingByPhase = (name: string, filter: SplitFilter = {}) =>
  getBattingSplit(name, 'phase', filter)
export const getBattingByOpponent = (name: string, filter: SplitFilter = {}) =>
  getBattingSplit(name, 'opponent', filter)
export const getBattingByVenue = (name: string, filter: SplitFilter = {}) =>
  getBattingSplit(name, 'venue', filter)
export const getBattingByBowlingType = (name: string, filter: SplitFilter = {}) =>
  getBattingSplit(name, 'bowlingType', filter)

export const getBowlingByPhase = (name: string, filter: SplitFilter = {}) =>
  getBowlingSplit(name, 'phase', filter)
export const getBowlingByOpponent = (name: string, filter: SplitFilter = {}) =>
  getBowlingSplit(name, 'opponent', filter)
export const getBowlingByVenue = (name: string, filter: SplitFilter = {}) =>
  getBowlingSplit(name, 'venue', filter)
export const getBowlingByBowlingType = (name: string, filter: SplitFilter = {}) =>
  getBowlingSplit(name, 'bowlingType', filter)
export const getBattingByBowlerStyle = (name: string, filter: SplitFilter = {}) =>
  getBattingSplit(name, 'bowlerStyle', filter)
export const getBowlingByBatterHand = (name: string, filter: SplitFilter = {}) =>
  getBowlingSplit(name, 'batterHand', filter)