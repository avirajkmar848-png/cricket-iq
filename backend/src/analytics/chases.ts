import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { memo } from '../lib/memo.js'

export type ChaseFilter = { season?: number }

export type ChaseBucket = {
  label: string
  situations: number
  winPct: number
}

export type SteepestChase = {
  matchId: number
  season: number
  team: { id: number; name: string; shortName: string }
  opponent: { id: number; name: string; shortName: string }
  peakRequiredRate: number
  wicketsInHand: number
  ballsLeft: number
}

export type ChaseSummary = {
  season: number | null
  chases: number
  situations: number
  winPct: number
  byRequiredRate: ChaseBucket[]
  byWickets: ChaseBucket[]
  steepest: SteepestChase[]
}

const RATE_LABELS = ['Under 6', '6-8', '8-10', '10-12', '12+']
const WICKET_LABELS = ['8+', '6-7', '4-5', '0-3']

/**
 * A "chase" is a second innings whose stored target is exactly the
 * first-innings total plus one, in a match that produced a winner.
 *
 * A "situation" is the end of one over of that chase, excluding the last over
 * of the innings: by then the result is settled, and keeping it would pull
 * every bucket towards 100% or 0%.
 *
 * This fragment is the only definition of either term. The totals, both
 * breakdowns and the steepest-chase list all read from it, so they cannot
 * disagree about what was counted.
 */
function situationsCte(filter: ChaseFilter): Prisma.Sql {
  const season = filter.season ?? null

  return Prisma.sql`
    WITH inn1 AS (
      SELECT "matchId", sum("totalRuns")::int AS runs
      FROM deliveries
      WHERE inning = 1 AND NOT "isSuperOver"
      GROUP BY "matchId"
    ),
    inn2 AS (
      SELECT
        "matchId",
        max("target")::int AS target,
        max("battingTeamId")::int AS "chasingId",
        max("bowlingTeamId")::int AS "defendingId"
      FROM deliveries
      WHERE inning = 2 AND NOT "isSuperOver"
      GROUP BY "matchId"
    ),
    chases AS (
      SELECT
        i2."matchId",
        i2.target,
        i2."chasingId",
        i2."defendingId",
        m."winnerId",
        m."season"
      FROM inn2 i2
      JOIN inn1 i1 ON i1."matchId" = i2."matchId"
      JOIN matches m ON m.id = i2."matchId"
      WHERE i2.target = i1.runs + 1
        AND m."winnerId" IS NOT NULL
        AND (${season}::int IS NULL OR m."season" = ${season}::int)
    ),
    eoo AS (
      SELECT
        d."matchId",
        d.over,
        d."cumRuns",
        d."cumWickets",
        d."ballsLeft",
        row_number() OVER (
          PARTITION BY d."matchId", d.inning, d.over
          ORDER BY d."ballInOver" DESC, d.id DESC
        ) AS rn
      FROM deliveries d
      WHERE d.inning = 2 AND NOT d."isSuperOver"
    ),
    maxover AS (
      SELECT "matchId", max(over) AS last
      FROM deliveries
      WHERE inning = 2 AND NOT "isSuperOver"
      GROUP BY "matchId"
    ),
    situations AS (
      SELECT
        c."matchId",
        c."season",
        c."chasingId",
        c."defendingId",
        (c."winnerId" = c."chasingId") AS won,
        ((c.target - e."cumRuns") * 6.0 / NULLIF(e."ballsLeft", 0))::numeric AS rrr,
        (10 - e."cumWickets")::int AS "wicketsInHand",
        e."ballsLeft"::int AS "ballsLeft"
      FROM chases c
      JOIN eoo e ON e."matchId" = c."matchId" AND e.rn = 1
      JOIN maxover mo ON mo."matchId" = c."matchId"
      WHERE e.over < mo.last
        AND e."ballsLeft" > 0
    )
    SELECT * FROM situations
  `
}

/**
 * One decimal is deliberate. Bucket samples differ by a factor of five, so a
 * second decimal would suggest precision the data does not have.
 */
function percent(won: number, total: number) {
  return total ? Math.round((won / total) * 1000) / 10 : 0
}

type BucketRow = { bucket: number; situations: number; won: number }

function toBuckets(rows: BucketRow[], labels: string[]): ChaseBucket[] {
  return labels.map((label, index) => {
    const row = rows.find((item) => item.bucket === index + 1)
    const situations = row?.situations ?? 0
    const won = row?.won ?? 0

    return { label, situations, winPct: percent(won, situations) }
  })
}

async function loadBuckets(
  filter: ChaseFilter,
  dimension: 'rate' | 'wickets',
): Promise<BucketRow[]> {
  const bucketSql =
    dimension === 'rate'
      ? Prisma.sql`CASE
          WHEN rrr < 6 THEN 1
          WHEN rrr < 8 THEN 2
          WHEN rrr < 10 THEN 3
          WHEN rrr < 12 THEN 4
          ELSE 5
        END`
      : Prisma.sql`CASE
          WHEN "wicketsInHand" >= 8 THEN 1
          WHEN "wicketsInHand" >= 6 THEN 2
          WHEN "wicketsInHand" >= 4 THEN 3
          ELSE 4
        END`

  return prisma.$queryRaw<BucketRow[]>(Prisma.sql`
    WITH situations AS (
      ${situationsCte(filter)}
    )
    SELECT
      ${bucketSql} AS bucket,
      count(*)::int AS situations,
      count(*) FILTER (WHERE won)::int AS won
    FROM situations
    GROUP BY 1
    ORDER BY 1
  `)
}

type SteepestRow = {
  matchId: number
  season: number
  teamId: number
  teamName: string
  teamShort: string
  opponentId: number
  opponentName: string
  opponentShort: string
  peakRequiredRate: number
  wicketsInHand: number
  ballsLeft: number
}

export function getChaseSummary(filter: ChaseFilter): Promise<ChaseSummary> {
  return memo(`chases:${filter.season ?? 'all'}`, () => queryChaseSummary(filter))
}

async function queryChaseSummary(filter: ChaseFilter): Promise<ChaseSummary> {
  const [totals, rateRows, wicketRows, steepestRows] = await Promise.all([
    prisma.$queryRaw<{ situations: number; won: number; chases: number }[]>(
      Prisma.sql`
        WITH situations AS (
          ${situationsCte(filter)}
        )
        SELECT
          count(*)::int AS situations,
          count(*) FILTER (WHERE won)::int AS won,
          count(DISTINCT "matchId")::int AS chases
        FROM situations
      `,
    ),
    loadBuckets(filter, 'rate'),
    loadBuckets(filter, 'wickets'),
    prisma.$queryRaw<SteepestRow[]>(Prisma.sql`
      WITH situations AS (
        ${situationsCte(filter)}
      ),
      peaks AS (
        SELECT DISTINCT ON ("matchId")
          "matchId",
          season,
          "chasingId",
          "defendingId",
          rrr,
          "wicketsInHand",
          "ballsLeft"
        FROM situations
        WHERE won
        ORDER BY "matchId", rrr DESC, "ballsLeft" DESC
      )
      SELECT
        p."matchId"::int AS "matchId",
        p.season::int AS "season",
        t.id::int AS "teamId",
        t.name AS "teamName",
        t."shortName" AS "teamShort",
        o.id::int AS "opponentId",
        o.name AS "opponentName",
        o."shortName" AS "opponentShort",
        round(p.rrr, 1)::float8 AS "peakRequiredRate",
        p."wicketsInHand"::int AS "wicketsInHand",
        p."ballsLeft"::int AS "ballsLeft"
      FROM peaks p
      JOIN teams t ON t.id = p."chasingId"
      JOIN teams o ON o.id = p."defendingId"
      ORDER BY p.rrr DESC, p."ballsLeft" ASC, p."matchId" ASC
      LIMIT 10
    `),
  ])

  const total = totals[0] ?? { situations: 0, won: 0, chases: 0 }

  return {
    season: filter.season ?? null,
    chases: total.chases,
    situations: total.situations,
    winPct: percent(total.won, total.situations),
    byRequiredRate: toBuckets(rateRows, RATE_LABELS),
    byWickets: toBuckets(wicketRows, WICKET_LABELS),
    steepest: steepestRows.map((row) => ({
      matchId: row.matchId,
      season: row.season,
      team: { id: row.teamId, name: row.teamName, shortName: row.teamShort },
      opponent: {
        id: row.opponentId,
        name: row.opponentName,
        shortName: row.opponentShort,
      },
      peakRequiredRate: row.peakRequiredRate,
      wicketsInHand: row.wicketsInHand,
      ballsLeft: row.ballsLeft,
    })),
  }
}