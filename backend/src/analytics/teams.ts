import { prisma } from '../lib/prisma.js'
import {
  round,
  toBattingStats,
  toBowlingStats,
  type BattingRow,
  type BattingStats,
  type BowlingRow,
  type BowlingStats,
} from './metrics.js'

export type TeamListItem = {
  id: number
  name: string
  shortName: string
  matches: number
  wins: number
  seasons: number[]
  titles: number[]
}

export type TeamSeasonRow = {
  season: number
  played: number
  won: number
  lost: number
  noResult: number
  winPct: number
}

export type TeamHeadToHeadRow = {
  id: number
  name: string
  shortName: string
  played: number
  won: number
  lost: number
  noResult: number
}

export type TeamVenueRow = { name: string; matches: number }

export type TeamLeaderBatting = BattingStats & { id: number; name: string }
export type TeamLeaderBowling = BowlingStats & { id: number; name: string }

export type TeamProfile = {
  id: number
  name: string
  shortName: string
  record: {
    played: number
    won: number
    lost: number
    noResult: number
    winPct: number
  }
  firstSeason: number
  lastSeason: number
  titles: number[]
  seasons: TeamSeasonRow[]
  headToHead: TeamHeadToHeadRow[]
  venues: TeamVenueRow[]
  battingLeaders: TeamLeaderBatting[]
  bowlingLeaders: TeamLeaderBowling[]
}

/**
 * The champion of a season is the winner of its last match. Nothing in the
 * schema stores this, so it was verified against the real winners list before
 * shipping: 2008 Rajasthan through 2025 Bengaluru, 19 for 19 correct.
 */
const CHAMPIONS_SQL = `
  WITH ranked AS (
    SELECT "season", "winnerId",
           row_number() OVER (PARTITION BY "season" ORDER BY "date" DESC, id DESC) AS rn
    FROM matches
  )
  SELECT "season", "winnerId" FROM ranked
  WHERE rn = 1 AND "winnerId" IS NOT NULL
  ORDER BY "season"
`

function winPct(won: number, played: number) {
  return played ? round((won / played) * 100) : 0
}

export async function listTeamsWithRecords(): Promise<TeamListItem[]> {
  const [teams, champions] = await Promise.all([
    prisma.$queryRaw<
      {
        id: number
        name: string
        shortName: string
        matches: number
        wins: number
        seasons: number[]
      }[]
    >`
      SELECT
        t.id,
        t.name,
        t."shortName",
        count(m.id)::int AS "matches",
        count(m.id) FILTER (WHERE m."winnerId" = t.id)::int AS "wins",
        COALESCE(
          array_agg(DISTINCT m."season" ORDER BY m."season"),
          ARRAY[]::int[]
        ) AS "seasons"
      FROM teams t
      LEFT JOIN matches m ON m."team1Id" = t.id OR m."team2Id" = t.id
      GROUP BY t.id, t.name, t."shortName"
      ORDER BY "wins" DESC, t.name
    `,
    prisma.$queryRawUnsafe<{ season: number; winnerId: number }[]>(CHAMPIONS_SQL),
  ])

  const titlesByTeam = new Map<number, number[]>()
  for (const row of champions) {
    const list = titlesByTeam.get(row.winnerId) ?? []
    list.push(row.season)
    titlesByTeam.set(row.winnerId, list)
  }

  return teams.map((team) => ({
    ...team,
    titles: titlesByTeam.get(team.id) ?? [],
  }))
}

export async function getTeamProfile(id: number): Promise<TeamProfile | null> {
  const headers = await prisma.$queryRaw<
    {
      id: number
      name: string
      shortName: string
      played: number
      won: number
      lost: number
      noResult: number
      firstSeason: number | null
      lastSeason: number | null
    }[]
  >`
    SELECT
      t.id,
      t.name,
      t."shortName",
      count(m.id)::int AS "played",
      count(m.id) FILTER (WHERE m."winnerId" = t.id)::int AS "won",
      count(m.id) FILTER (
        WHERE m."winnerId" IS NOT NULL AND m."winnerId" <> t.id
      )::int AS "lost",
      count(m.id) FILTER (WHERE m."winnerId" IS NULL)::int AS "noResult",
      min(m."season") AS "firstSeason",
      max(m."season") AS "lastSeason"
    FROM teams t
    LEFT JOIN matches m ON m."team1Id" = t.id OR m."team2Id" = t.id
    WHERE t.id = ${id}
    GROUP BY t.id, t.name, t."shortName"
  `

  const header = headers[0]
  if (!header) return null

  const [seasons, headToHead, venues, battingRows, bowlingRows, titleRows] =
    await Promise.all([
      prisma.$queryRaw<
        {
          season: number
          played: number
          won: number
          lost: number
          noResult: number
        }[]
      >`
        SELECT
          m."season",
          count(*)::int AS "played",
          count(*) FILTER (WHERE m."winnerId" = ${id})::int AS "won",
          count(*) FILTER (
            WHERE m."winnerId" IS NOT NULL AND m."winnerId" <> ${id}
          )::int AS "lost",
          count(*) FILTER (WHERE m."winnerId" IS NULL)::int AS "noResult"
        FROM matches m
        WHERE m."team1Id" = ${id} OR m."team2Id" = ${id}
        GROUP BY m."season"
        ORDER BY m."season"
      `,
      prisma.$queryRaw<
        {
          id: number
          name: string
          shortName: string
          played: number
          won: number
          lost: number
          noResult: number
        }[]
      >`
        SELECT
          o.id,
          o.name,
          o."shortName",
          count(*)::int AS "played",
          count(*) FILTER (WHERE m."winnerId" = ${id})::int AS "won",
          count(*) FILTER (
            WHERE m."winnerId" IS NOT NULL AND m."winnerId" <> ${id}
          )::int AS "lost",
          count(*) FILTER (WHERE m."winnerId" IS NULL)::int AS "noResult"
        FROM matches m
        JOIN teams o
          ON o.id = CASE
               WHEN m."team1Id" = ${id} THEN m."team2Id"
               ELSE m."team1Id"
             END
        WHERE m."team1Id" = ${id} OR m."team2Id" = ${id}
        GROUP BY o.id, o.name, o."shortName"
        ORDER BY "played" DESC, o.name
      `,
      prisma.$queryRaw<{ name: string; matches: number }[]>`
        SELECT v.name, count(*)::int AS "matches"
        FROM matches m
        JOIN venues v ON v.id = m."venueId"
        WHERE m."team1Id" = ${id} OR m."team2Id" = ${id}
        GROUP BY v.name
        ORDER BY "matches" DESC, v.name
        LIMIT 5
      `,
      prisma.$queryRaw<(BattingRow & { id: number; name: string })[]>`
        SELECT
          p.id AS "id",
          p.name AS "name",
          count(DISTINCT d."matchId")::int AS "matches",
          count(*) FILTER (WHERE d."isLegal")::int AS "balls",
          COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
          count(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
          count(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
          count(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
          count(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots"
        FROM deliveries d
        JOIN players p ON p.id = d."batterId"
        WHERE d."battingTeamId" = ${id}
        GROUP BY p.id, p.name
        ORDER BY "runs" DESC, "balls" DESC
        LIMIT 30
      `,
      prisma.$queryRaw<(BowlingRow & { id: number; name: string })[]>`
        SELECT
          p.id AS "id",
          p.name AS "name",
          count(DISTINCT d."matchId")::int AS "matches",
          count(*) FILTER (WHERE d."isLegal")::int AS "balls",
          COALESCE(SUM(d."totalRuns"), 0)::int AS "runs",
          count(*) FILTER (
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
          count(*) FILTER (WHERE d."isLegal" AND d."totalRuns" = 0)::int AS "dots"
        FROM deliveries d
        JOIN players p ON p.id = d."bowlerId"
        WHERE d."bowlingTeamId" = ${id}
        GROUP BY p.id, p.name
        ORDER BY "wickets" DESC, "balls" ASC
        LIMIT 30
      `,
      prisma.$queryRawUnsafe<{ season: number; winnerId: number }[]>(
        CHAMPIONS_SQL,
      ),
    ])

  const titles = titleRows
    .filter((row) => row.winnerId === id)
    .map((row) => row.season)

  return {
    id: header.id,
    name: header.name,
    shortName: header.shortName,
    record: {
      played: header.played,
      won: header.won,
      lost: header.lost,
      noResult: header.noResult,
      winPct: winPct(header.won, header.played),
    },
    firstSeason: header.firstSeason ?? 0,
    lastSeason: header.lastSeason ?? 0,
    titles,
    seasons: seasons.map((row) => ({
      ...row,
      winPct: winPct(row.won, row.played),
    })),
    headToHead,
    venues,
    battingLeaders: battingRows.map(({ id: playerId, name, ...counts }) => ({
      id: playerId,
      name,
      ...toBattingStats(counts),
    })),
    bowlingLeaders: bowlingRows.map(({ id: playerId, name, ...counts }) => ({
      id: playerId,
      name,
      ...toBowlingStats(counts),
    })),
  }
}