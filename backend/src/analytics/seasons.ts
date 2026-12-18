import { prisma } from '../lib/prisma.js'

type SeasonRow = {
  season: number
  championId: number
  champion: string
  championName: string
  runnerUpId: number
  runnerUp: string
  runnerUpName: string
  finalDate: string
  venue: string
  margin: number
  marginType: 'runs' | 'wickets'
}

export type SeasonSummary = {
  season: number
  champion: { id: number; name: string; shortName: string }
  runnerUp: { id: number; name: string; shortName: string }
  finalDate: string
  venue: string
  margin: number
  marginType: 'runs' | 'wickets'
}

/**
 * A season's final is its last match by date. The margin comes from the two
 * innings: runs difference if the winner batted first, wickets in hand if it
 * chased. Super overs never decided any of the 19 finals in the archive.
 */
export async function listSeasons(): Promise<SeasonSummary[]> {
  const rows = await prisma.$queryRaw<SeasonRow[]>`
    WITH finals AS (
      SELECT DISTINCT ON (season)
        id, season, date, "team1Id", "team2Id", "winnerId", "venueId"
      FROM matches
      ORDER BY season, date DESC, id DESC
    ),
    innings AS (
      SELECT
        d."matchId",
        d.inning,
        d."battingTeamId" AS "teamId",
        SUM(d."totalRuns")::int AS runs,
        MAX(d."cumWickets")::int AS wickets
      FROM deliveries d
      JOIN finals f ON f.id = d."matchId"
      WHERE NOT d."isSuperOver"
      GROUP BY d."matchId", d.inning, d."battingTeamId"
    )
    SELECT
      f.season AS season,
      w.id AS "championId",
      w."shortName" AS champion,
      w.name AS "championName",
      r.id AS "runnerUpId",
      r."shortName" AS "runnerUp",
      r.name AS "runnerUpName",
      to_char(f.date, 'YYYY-MM-DD') AS "finalDate",
      v.name AS venue,
      CASE
        WHEN wi.inning = 1 THEN (wi.runs - ri.runs)::int
        ELSE (10 - wi.wickets)::int
      END AS margin,
      CASE
        WHEN wi.inning = 1 THEN 'runs'
        ELSE 'wickets'
      END AS "marginType"
    FROM finals f
    JOIN innings wi
      ON wi."matchId" = f.id AND wi."teamId" = f."winnerId"
    JOIN innings ri
      ON ri."matchId" = f.id AND ri."teamId" <> f."winnerId"
    JOIN teams w ON w.id = f."winnerId"
    JOIN teams r ON r.id = ri."teamId"
    JOIN venues v ON v.id = f."venueId"
    WHERE f."winnerId" IS NOT NULL
    ORDER BY f.season DESC
  `

  return rows.map((row) => ({
    season: row.season,
    champion: {
      id: row.championId,
      name: row.championName,
      shortName: row.champion,
    },
    runnerUp: {
      id: row.runnerUpId,
      name: row.runnerUpName,
      shortName: row.runnerUp,
    },
    finalDate: row.finalDate,
    venue: row.venue,
    margin: row.margin,
    marginType: row.marginType === 'runs' ? 'runs' : 'wickets',
  }))
}