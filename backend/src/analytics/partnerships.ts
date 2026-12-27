import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { round } from './metrics.js'
import { memo } from '../lib/memo.js'

export type PartnershipFilter = { season?: number }

export type PartnershipOptions = {
  minRuns: number
  page: number
  pageSize: number
}

export type PartnershipBatter = { id: number; name: string }

export type Partnership = {
  /** Identifies the stand: one match, one innings, one wicket number. */
  matchId: number
  inning: number
  runs: number
  balls: number
  runRate: number
  season: number
  /** 1 = opening stand, 10 = last-wicket stand. */
  wicketNo: number
  endedByWicket: boolean
  team: string
  opponent: string
  /** Always two, sorted by name so the same pair never flips order. */
  batters: PartnershipBatter[]
}

type PartnershipSqlRow = {
  matchId: number
  inning: number
  runs: number
  balls: number
  season: number
  wicketNo: number
  endedByWicket: boolean
  team: string
  opponent: string
  bat1Id: number
  bat1Name: string
  bat2Id: number
  bat2Name: string
  total: number
}

/**
 * Partnerships are stored nowhere: they are rebuilt from the ball stream.
 * `stand` counts the wickets that fell *before* each ball, so every ball
 * between two wickets belongs to exactly one stand.
 *
 * `nStrikers` is how many different batters faced a ball in the stand.
 * A retired hurt batter leaves the pair but not the stand, so those stands
 * contain three ids. They are excluded by the queries below rather than
 * guessed at — the seed did not load Cricsheet's `player_out`, so there is
 * no way to know which of the three actually walked off.
 *
 * One function, two callers: the rows and the total therefore agree on
 * what counts as a partnership, always.
 */
function standsCte(filter: PartnershipFilter): Prisma.Sql {
  const season = filter.season ?? null

  return Prisma.sql`
    WITH marked AS (
      SELECT
        d."matchId",
        d."inning",
        d."season",
        d."battingTeamId",
        d."bowlingTeamId",
        d."batterId",
        d."totalRuns",
        d."isLegal",
        d."isWicket",
        SUM(CASE WHEN d."isWicket" THEN 1 ELSE 0 END) OVER (
          PARTITION BY d."matchId", d."inning"
          ORDER BY d."over", d."ballInOver", d.id
          ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
        ) AS stand
      FROM deliveries d
      WHERE NOT d."isSuperOver"
      AND (${season}::int IS NULL OR d."season" = ${season}::int)
    ),
    stands AS (
      SELECT
        "matchId",
        "inning",
        COALESCE(stand, 0) AS stand,
        max("season")::int AS season,
        max("battingTeamId")::int AS "teamId",
        max("bowlingTeamId")::int AS "opponentId",
        sum("totalRuns")::int AS runs,
        count(*) FILTER (WHERE "isLegal")::int AS balls,
        count(DISTINCT "batterId")::int AS "nStrikers",
        array_agg(DISTINCT "batterId" ORDER BY "batterId") AS "strikerIds",
        bool_or("isWicket") AS "endedByWicket"
      FROM marked
      GROUP BY "matchId", "inning", COALESCE(stand, 0)
    )
  `
}

function toPartnership(row: PartnershipSqlRow): Partnership {
  const batters = [
    { id: row.bat1Id, name: row.bat1Name },
    { id: row.bat2Id, name: row.bat2Name },
  ].sort((a, b) => a.name.localeCompare(b.name))

  return {
    matchId: row.matchId,
    inning: row.inning,
    runs: row.runs,
    balls: row.balls,
    runRate: row.balls > 0 ? round((row.runs * 6) / row.balls) : 0,
    season: row.season,
    wicketNo: row.wicketNo,
    endedByWicket: row.endedByWicket,
    team: row.team,
    opponent: row.opponent,
    batters,
  }
}

export function listPartnerships(
  filter: PartnershipFilter,
  options: PartnershipOptions,
) {
  const { minRuns, page, pageSize } = options
  const key = `partnerships:${filter.season ?? 'all'}:${minRuns}:${page}:${pageSize}`
  return memo(key, () => queryPartnerships(filter, options))
}

async function queryPartnerships(
  filter: PartnershipFilter,
  options: PartnershipOptions,
) {
  const { minRuns, page, pageSize } = options

  const rows = await prisma.$queryRaw<PartnershipSqlRow[]>(Prisma.sql`
    ${standsCte(filter)}
    SELECT
      f."matchId",
      f."inning",
      f.runs,
      f.balls,
      f.season,
      (f.stand + 1)::int AS "wicketNo",
      f."endedByWicket",
      t."shortName" AS team,
      o."shortName" AS opponent,
      b1.id AS "bat1Id",
      b1.name AS "bat1Name",
      b2.id AS "bat2Id",
      b2.name AS "bat2Name",
      count(*) OVER ()::int AS total
    FROM stands f
    JOIN teams t ON t.id = f."teamId"
    JOIN teams o ON o.id = f."opponentId"
    JOIN players b1 ON b1.id = (f."strikerIds")[1]
    JOIN players b2 ON b2.id = (f."strikerIds")[2]
    WHERE f."nStrikers" = 2 AND f.runs >= ${minRuns}::int
    ORDER BY f.runs DESC, f.balls ASC
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
  `)

  // A page past the end returns no rows, and the window count dies with
  // them. Only that case pays for a second pass. Page 1 of an empty
  // filter really does have zero partnerships, so no query is wasted.
  const total =
    rows.length > 0
      ? rows[0].total
      : page === 1
        ? 0
        : await countPartnerships(filter, minRuns)

  return {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
    minRuns,
    season: filter.season ?? null,
    data: rows.map(toPartnership),
  }
}

async function countPartnerships(
  filter: PartnershipFilter,
  minRuns: number,
): Promise<number> {
  const rows = await prisma.$queryRaw<{ total: number }[]>(Prisma.sql`
    ${standsCte(filter)}
    SELECT count(*)::int AS total
    FROM stands
    WHERE "nStrikers" = 2 AND runs >= ${minRuns}::int
  `)

  return rows[0]?.total ?? 0
}