import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'

type BattingMilestoneRow = {
  playerId: number
  name: string
  centuries: number
  fifties: number
}

type BowlingMilestoneRow = {
  playerId: number
  name: string
  fiveWicketHauls: number
  fourWicketHauls: number
}

type HatTrickRow = {
  playerId: number
  name: string
  count: number
}

export type BattingMilestoneRecord = {
  player: { id: number; name: string }
  centuries: number
  fifties: number
}

export type BowlingMilestoneRecord = {
  player: { id: number; name: string }
  fiveWicketHauls: number
  fourWicketHauls: number
}

export type HatTrickRecord = {
  player: { id: number; name: string }
  count: number
}

export type MilestonesData = {
  mostHundreds: BattingMilestoneRecord[]
  mostFifties: BattingMilestoneRecord[]
  mostFiveWicketHauls: BowlingMilestoneRecord[]
  mostFourWicketHauls: BowlingMilestoneRecord[]
  hatTricks: HatTrickRecord[]
}

export async function getMilestones(limit: number): Promise<MilestonesData> {
  const [battingRows, bowlingRows, hatTrickRows] = await Promise.all([
    // One row per player innings, then count 100+ and 50-99 scores.
    prisma.$queryRaw<BattingMilestoneRow[]>(Prisma.sql`
      WITH innings AS (
        SELECT
          d."batterId" AS "playerId",
          d."matchId",
          d.inning,
          SUM(d."batRuns")::int AS runs
        FROM deliveries d
        WHERE NOT d."isSuperOver"
        GROUP BY d."batterId", d."matchId", d.inning
      )
      SELECT
        p.id AS "playerId",
        p.name AS name,
        COUNT(*) FILTER (WHERE i.runs >= 100)::int AS centuries,
        COUNT(*) FILTER (WHERE i.runs >= 50 AND i.runs < 100)::int AS fifties
      FROM innings i
      JOIN players p ON p.id = i."playerId"
      GROUP BY p.id, p.name
      HAVING COUNT(*) FILTER (WHERE i.runs >= 50) > 0
    `),

    // Credited wickets per bowler per innings (run outs and retirements excluded).
    prisma.$queryRaw<BowlingMilestoneRow[]>(Prisma.sql`
      WITH innings AS (
        SELECT
          d."bowlerId" AS "playerId",
          d."matchId",
          d.inning,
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
          )::int AS wickets
        FROM deliveries d
        WHERE NOT d."isSuperOver"
        GROUP BY d."bowlerId", d."matchId", d.inning
      )
      SELECT
        p.id AS "playerId",
        p.name AS name,
        COUNT(*) FILTER (WHERE i.wickets >= 5)::int AS "fiveWicketHauls",
        COUNT(*) FILTER (WHERE i.wickets = 4)::int AS "fourWicketHauls"
      FROM innings i
      JOIN players p ON p.id = i."playerId"
      GROUP BY p.id, p.name
      HAVING COUNT(*) FILTER (WHERE i.wickets >= 4) > 0
    `),

    // Hat-trick = 3 credited wickets on 3 consecutive legal balls
    // by the same bowler in the same innings.
    prisma.$queryRaw<HatTrickRow[]>(Prisma.sql`
      WITH legal AS (
        SELECT
          d."matchId",
          d.inning,
          d."bowlerId" AS "playerId",
          d.over,
          d."ballInOver",
          d.id,
          (
            d."isWicket"
              AND d."wicketKind" IS NOT NULL
              AND d."wicketKind" NOT IN (
                'run out',
                'retired out',
                'retired hurt',
                'obstructing the field',
                'timed out'
              )
          ) AS credited
        FROM deliveries d
        WHERE d."isLegal" AND NOT d."isSuperOver"
      ),
      marked AS (
        SELECT
          *,
          LAG(credited) OVER w AS prev1,
          LAG(credited, 2) OVER w AS prev2
        FROM legal
        WINDOW w AS (
          PARTITION BY "matchId", inning, "playerId"
          ORDER BY over, "ballInOver", id
        )
      )
      SELECT
        p.id AS "playerId",
        p.name AS name,
        COUNT(*)::int AS count
      FROM marked m
      JOIN players p ON p.id = m."playerId"
      WHERE m.credited AND m.prev1 AND m.prev2
      GROUP BY p.id, p.name
    `),
  ])

  const batting = battingRows.map(({ playerId, name, ...counts }) => ({
    player: { id: playerId, name },
    ...counts,
  }))
  const bowling = bowlingRows.map(({ playerId, name, ...counts }) => ({
    player: { id: playerId, name },
    ...counts,
  }))
  const hatTricks = hatTrickRows.map(({ playerId, name, count }) => ({
    player: { id: playerId, name },
    count,
  }))

  const byName = (
    a: { player: { name: string } },
    b: { player: { name: string } },
  ) => a.player.name.localeCompare(b.player.name)

  return {
    mostHundreds: [...batting]
      .sort(
        (a, b) =>
          b.centuries - a.centuries || b.fifties - a.fifties || byName(a, b),
      )
      .slice(0, limit),
    mostFifties: [...batting]
      .sort(
        (a, b) =>
          b.fifties - a.fifties || b.centuries - a.centuries || byName(a, b),
      )
      .slice(0, limit),
    mostFiveWicketHauls: [...bowling]
      .sort(
        (a, b) =>
          b.fiveWicketHauls - a.fiveWicketHauls ||
          b.fourWicketHauls - a.fourWicketHauls ||
          byName(a, b),
      )
      .slice(0, limit),
    mostFourWicketHauls: [...bowling]
      .sort(
        (a, b) =>
          b.fourWicketHauls - a.fourWicketHauls ||
          b.fiveWicketHauls - a.fiveWicketHauls ||
          byName(a, b),
      )
      .slice(0, limit),
    hatTricks: [...hatTricks]
      .sort((a, b) => b.count - a.count || byName(a, b))
      .slice(0, limit),
  }
}

export type PlayerMilestones = {
  centuries: number
  fifties: number
  fiveWicketHauls: number
  fourWicketHauls: number
}

/** One player's milestone counts, optionally limited to a season. */
export async function getPlayerMilestones(
  playerId: number,
  season?: number,
): Promise<PlayerMilestones> {
  const seasonFilter = season ?? null

  const rows = await prisma.$queryRaw<PlayerMilestones[]>(Prisma.sql`
    WITH batting_innings AS (
      SELECT d."matchId", d.inning, SUM(d."batRuns")::int AS runs
      FROM deliveries d
      WHERE d."batterId" = ${playerId}
        AND NOT d."isSuperOver"
        AND (${seasonFilter}::int IS NULL OR d."season" = ${seasonFilter}::int)
      GROUP BY d."matchId", d.inning
    ),
    bowling_innings AS (
      SELECT
        d."matchId",
        d.inning,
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
        )::int AS wickets
      FROM deliveries d
      WHERE d."bowlerId" = ${playerId}
        AND NOT d."isSuperOver"
        AND (${seasonFilter}::int IS NULL OR d."season" = ${seasonFilter}::int)
      GROUP BY d."matchId", d.inning
    )
    SELECT
      (SELECT COUNT(*) FILTER (WHERE runs >= 100)::int FROM batting_innings) AS centuries,
      (SELECT COUNT(*) FILTER (WHERE runs >= 50 AND runs < 100)::int FROM batting_innings) AS fifties,
      (SELECT COUNT(*) FILTER (WHERE wickets >= 5)::int FROM bowling_innings) AS "fiveWicketHauls",
      (SELECT COUNT(*) FILTER (WHERE wickets = 4)::int FROM bowling_innings) AS "fourWicketHauls"
  `)

  const row = rows[0]
  return {
    centuries: row?.centuries ?? 0,
    fifties: row?.fifties ?? 0,
    fiveWicketHauls: row?.fiveWicketHauls ?? 0,
    fourWicketHauls: row?.fourWicketHauls ?? 0,
  }
}