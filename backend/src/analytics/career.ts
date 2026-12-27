import { prisma } from '../lib/prisma.js'
import {
  toBattingStats,
  toBowlingStats,
  type BattingRow,
  type BattingStats,
  type BowlingRow,
  type BowlingStats,
} from './metrics.js'

type BattingSeasonRow = BattingRow & { season: number }
type BowlingSeasonRow = BowlingRow & { season: number }

export type SeasonBatting = { season: number; stats: BattingStats }
export type SeasonBowling = { season: number; stats: BowlingStats }

/**
 * One row per season the player batted in, using the same counting rules
 * and rate formulas as getBattingStats.
 */
export async function getBattingBySeason(playerId: number): Promise<SeasonBatting[]> {
  const rows = await prisma.$queryRaw<BattingSeasonRow[]>`
    SELECT
      d."season"::int AS "season",
      COUNT(DISTINCT d."matchId")::int AS "matches",
      COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
      COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
      COUNT(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
      COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
      COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
      COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
    FROM deliveries d
    WHERE d."batterId" = ${playerId}
    AND NOT d."isSuperOver"
    GROUP BY d."season"
    ORDER BY d."season"
  `

  return rows.map(({ season, ...row }) => ({ season, stats: toBattingStats(row) }))
}

/**
 * One row per season the player bowled in — credited wickets only,
 * exactly as getBowlingStats counts them.
 */
export async function getBowlingBySeason(playerId: number): Promise<SeasonBowling[]> {
  const rows = await prisma.$queryRaw<BowlingSeasonRow[]>`
    SELECT
      d."season"::int AS "season",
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
    WHERE d."bowlerId" = ${playerId}
  AND NOT d."isSuperOver"
    GROUP BY d."season"
    ORDER BY d."season"
  `

  return rows.map(({ season, ...row }) => ({ season, stats: toBowlingStats(row) }))
}