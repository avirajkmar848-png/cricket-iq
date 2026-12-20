import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'
import { getMilestones, type MilestonesData } from './milestones.js'
import { memo } from '../lib/memo.js'

type TeamTotalRow = {
  matchId: number
  season: number
  team: string
  opponent: string
  venue: string
  runs: number
  wickets: number
}

type HighestScoreRow = {
  matchId: number
  season: number
  playerId: number
  name: string
  team: string
  opponent: string
  runs: number
  balls: number
  outs: number
}

type BestBowlingRow = {
  matchId: number
  season: number
  playerId: number
  name: string
  team: string
  opponent: string
  wickets: number
  runs: number
  balls: number
}

type WinByRunsRow = {
  matchId: number
  season: number
  winner: string
  loser: string
  winnerRuns: number
  loserRuns: number
  margin: number
}

type WinByWicketsRow = {
  matchId: number
  season: number
  winner: string
  loser: string
  wickets: number
  balls: number
}

export type TeamTotalRecord = TeamTotalRow

export type HighestScoreRecord = {
  matchId: number
  season: number
  player: { id: number; name: string }
  team: string
  opponent: string
  runs: number
  balls: number
  notOut: boolean
}

export type BestBowlingRecord = {
  matchId: number
  season: number
  player: { id: number; name: string }
  team: string
  opponent: string
  wickets: number
  runs: number
  balls: number
}

export type WinByRunsRecord = WinByRunsRow
export type WinByWicketsRecord = WinByWicketsRow

export type RecordsData = {
  highestTotals: TeamTotalRecord[]
  lowestTotals: TeamTotalRecord[]
  highestScores: HighestScoreRecord[]
  bestBowling: BestBowlingRecord[]
   biggestWinsByRuns: WinByRunsRecord[]
  biggestWinsByWickets: WinByWicketsRecord[]
} & MilestonesData

/**
 * One definition of a team innings: runs, wickets lost and legal balls.
 * Super overs are excluded because they are not part of the match proper.
 */
const INNINGS_SQL = Prisma.sql`
  WITH innings AS (
    SELECT
      d."matchId",
      d.inning,
      d."battingTeamId" AS "teamId",
      SUM(d."totalRuns")::int AS runs,
      MAX(d."cumWickets")::int AS wickets,
      COUNT(*) FILTER (WHERE d."isLegal")::int AS balls
    FROM deliveries d
    WHERE NOT d."isSuperOver"
    GROUP BY d."matchId", d.inning, d."battingTeamId"
  )
`

export function getRecords(limit = 5): Promise<RecordsData> {
  return memo(`records:${limit}`, () => queryRecords(limit))
}

async function queryRecords(limit: number): Promise<RecordsData> {  const [
    highestTotals,
    lowestTotals,
    highestScoreRows,
    bestBowlingRows,
    biggestWinsByRuns,
    biggestWinsByWickets,
    milestones,
  ] = await Promise.all([
    prisma.$queryRaw<TeamTotalRow[]>(Prisma.sql`
      ${INNINGS_SQL}
      SELECT
        i."matchId" AS "matchId",
        m.season AS season,
        t."shortName" AS team,
        opp."shortName" AS opponent,
        v.name AS venue,
        i.runs AS runs,
        i.wickets AS wickets
      FROM innings i
      JOIN matches m ON m.id = i."matchId"
      JOIN teams t ON t.id = i."teamId"
      JOIN teams opp
        ON opp.id = CASE
             WHEN m."team1Id" = i."teamId" THEN m."team2Id"
             ELSE m."team1Id"
           END
      JOIN venues v ON v.id = m."venueId"
      ORDER BY i.runs DESC, i.balls ASC
      LIMIT ${limit}
    `),

    prisma.$queryRaw<TeamTotalRow[]>(Prisma.sql`
      ${INNINGS_SQL}
      SELECT
        i."matchId" AS "matchId",
        m.season AS season,
        t."shortName" AS team,
        opp."shortName" AS opponent,
        v.name AS venue,
        i.runs AS runs,
        i.wickets AS wickets
      FROM innings i
      JOIN matches m ON m.id = i."matchId"
      JOIN teams t ON t.id = i."teamId"
      JOIN teams opp
        ON opp.id = CASE
             WHEN m."team1Id" = i."teamId" THEN m."team2Id"
             ELSE m."team1Id"
           END
      JOIN venues v ON v.id = m."venueId"
      WHERE i.wickets >= 10
      ORDER BY i.runs ASC, i.balls ASC
      LIMIT ${limit}
    `),

    prisma.$queryRaw<HighestScoreRow[]>(Prisma.sql`
      WITH batting AS (
        SELECT
          d."matchId",
          d.inning,
          d."batterId" AS "playerId",
          d."battingTeamId" AS "teamId",
          SUM(d."batRuns")::int AS runs,
          COUNT(*) FILTER (WHERE d."isLegal")::int AS balls,
          COUNT(*) FILTER (WHERE d."isBatterOut")::int AS outs
        FROM deliveries d
        WHERE NOT d."isSuperOver"
        GROUP BY d."matchId", d.inning, d."batterId", d."battingTeamId"
      )
      SELECT
        b."matchId" AS "matchId",
        m.season AS season,
        b."playerId" AS "playerId",
        p.name AS name,
        t."shortName" AS team,
        opp."shortName" AS opponent,
        b.runs AS runs,
        b.balls AS balls,
        b.outs AS outs
      FROM batting b
      JOIN matches m ON m.id = b."matchId"
      JOIN players p ON p.id = b."playerId"
      JOIN teams t ON t.id = b."teamId"
      JOIN teams opp
        ON opp.id = CASE
             WHEN m."team1Id" = b."teamId" THEN m."team2Id"
             ELSE m."team1Id"
           END
      ORDER BY b.runs DESC, b.balls ASC
      LIMIT ${limit}
    `),

    prisma.$queryRaw<BestBowlingRow[]>(Prisma.sql`
      WITH bowling AS (
        SELECT
          d."matchId",
          d.inning,
          d."bowlerId" AS "playerId",
          d."bowlingTeamId" AS "teamId",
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
          )::int AS wickets,
          SUM(d."totalRuns")::int AS runs,
          COUNT(*) FILTER (WHERE d."isLegal")::int AS balls
        FROM deliveries d
        WHERE NOT d."isSuperOver"
        GROUP BY d."matchId", d.inning, d."bowlerId", d."bowlingTeamId"
      )
      SELECT
        b."matchId" AS "matchId",
        m.season AS season,
        b."playerId" AS "playerId",
        p.name AS name,
        t."shortName" AS team,
        opp."shortName" AS opponent,
        b.wickets AS wickets,
        b.runs AS runs,
        b.balls AS balls
      FROM bowling b
      JOIN matches m ON m.id = b."matchId"
      JOIN players p ON p.id = b."playerId"
      JOIN teams t ON t.id = b."teamId"
      JOIN teams opp
        ON opp.id = CASE
             WHEN m."team1Id" = b."teamId" THEN m."team2Id"
             ELSE m."team1Id"
           END
      WHERE b.wickets > 0
      ORDER BY b.wickets DESC, b.runs ASC, b.balls ASC
      LIMIT ${limit}
    `),

    prisma.$queryRaw<WinByRunsRow[]>(Prisma.sql`
      ${INNINGS_SQL}
      SELECT
        m.id AS "matchId",
        m.season AS season,
        w."shortName" AS winner,
        l."shortName" AS loser,
        i1.runs AS "winnerRuns",
        i2.runs AS "loserRuns",
        (i1.runs - i2.runs)::int AS margin
      FROM innings i1
      JOIN innings i2
        ON i2."matchId" = i1."matchId" AND i2.inning = 2
      JOIN matches m ON m.id = i1."matchId"
      JOIN teams w ON w.id = i1."teamId"
      JOIN teams l ON l.id = i2."teamId"
      WHERE i1.inning = 1
        AND m."winnerId" = i1."teamId"
      ORDER BY margin DESC, i2.balls ASC
      LIMIT ${limit}
    `),

    prisma.$queryRaw<WinByWicketsRow[]>(Prisma.sql`
      ${INNINGS_SQL}
      SELECT
        m.id AS "matchId",
        m.season AS season,
        w."shortName" AS winner,
        l."shortName" AS loser,
        (10 - i2.wickets)::int AS wickets,
        i2.balls AS balls
      FROM innings i1
      JOIN innings i2
        ON i2."matchId" = i1."matchId" AND i2.inning = 2
      JOIN matches m ON m.id = i1."matchId"
      JOIN teams w ON w.id = i2."teamId"
      JOIN teams l ON l.id = i1."teamId"
      WHERE i1.inning = 1
        AND m."winnerId" = i2."teamId"
            ORDER BY wickets DESC, i2.balls ASC
      LIMIT ${limit}
    `),

    getMilestones(limit),
  ])

  return {
    highestTotals,
    lowestTotals,
    highestScores: highestScoreRows.map(({ playerId, name, outs, ...row }) => ({
      ...row,
      player: { id: playerId, name },
      notOut: outs === 0,
    })),
    bestBowling: bestBowlingRows.map(({ playerId, name, ...row }) => ({
      ...row,
      player: { id: playerId, name },
    })),
    biggestWinsByRuns,
    biggestWinsByWickets,
    ...milestones,
  }
}