import { Prisma } from '../generated/prisma/client.js'
import { prisma } from '../lib/prisma.js'

export type MatchTeam = {
  id: number
  name: string
  shortName: string
}

export type MatchResultType = 'win' | 'tie' | 'no result'

export type MatchListItem = {
  id: number
  date: string
  season: number
  venue: string
  team1: MatchTeam
  team2: MatchTeam
  result: string
  resultType: MatchResultType
}

export type MatchListResult = {
  page: number
  pageSize: number
  total: number
  totalPages: number
  data: MatchListItem[]
}

export type MatchOver = {
  over: number
  runs: number
  wickets: number
  cumRuns: number
  cumWickets: number
}

export type MatchBall = {
  id: number
  over: number
  ballInOver: number
  batter: string
  bowler: string
  batRuns: number
  totalRuns: number
  extras: number
  isLegal: boolean
  isWide: boolean
  isNoBall: boolean
  isWicket: boolean
  wicketKind: string | null
  cumRuns: number
  cumWickets: number
}

export type MatchInnings = {
  inning: number
  isSuperOver: boolean
  label: string
  team: MatchTeam
  runs: number
  wickets: number
  legalBalls: number
  overs: MatchOver[]
  deliveries: MatchBall[]
}

export type MatchDetail = {
  id: number
  date: string
  season: number
  venue: { id: number; name: string; city: string | null }
  team1: MatchTeam
  team2: MatchTeam
  toss: { winner: MatchTeam; decision: string | null } | null
  resultType: MatchResultType
  result: string
  winner: MatchTeam | null
  superOverCount: number
  innings: MatchInnings[]
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

type OutcomeRow = {
  id: number
  soCount: number
  winnerId: number | null
  team1Id: number
  team1Name: string
  team1Short: string
  team2Id: number
  team2Name: string
  team2Short: string
  inn1TeamId: number | null
  inn1Runs: number | null
  inn1Wickets: number | null
  inn2TeamId: number | null
  inn2Runs: number | null
  inn2Wickets: number | null
  soFirstTeamId: number | null
  soFirstRuns: number | null
  soFirstWickets: number | null
  soChaseTeamId: number | null
  soChaseRuns: number | null
  soChaseWickets: number | null
}

type MatchOutcome = {
  resultType: MatchResultType
  result: string
  winner: MatchTeam | null
  superOverCount: number
}

/**
 * Turns the raw outcome rows into the result line shown on the list and
 * the detail header. Normal wins use the two main innings; tied matches
 * are decided by the LAST super-over pair (some matches played two).
 */
function describeOutcome(row: OutcomeRow): MatchOutcome {
  const teams = new Map<number, MatchTeam>([
    [row.team1Id, { id: row.team1Id, name: row.team1Name, shortName: row.team1Short }],
    [row.team2Id, { id: row.team2Id, name: row.team2Name, shortName: row.team2Short }],
  ])

  if (row.winnerId !== null) {
    const winner = teams.get(row.winnerId) ?? null
    let result = winner ? `${winner.name} won` : 'Win'

    if (winner && row.inn1TeamId !== null && row.inn2TeamId !== null) {
      if (row.winnerId === row.inn1TeamId) {
        if (row.inn1Runs !== null && row.inn2Runs !== null) {
          const margin = row.inn1Runs - row.inn2Runs
          result = `${winner.name} won by ${margin} ${margin === 1 ? 'run' : 'runs'}`
        }
      } else if (row.inn2Wickets !== null) {
        const margin = 10 - row.inn2Wickets
        result = `${winner.name} won by ${margin} ${margin === 1 ? 'wicket' : 'wickets'}`
      }
    }

    return { resultType: 'win', result, winner, superOverCount: 0 }
  }

  if (row.soCount > 0) {
    const first =
      row.soFirstTeamId !== null ? teams.get(row.soFirstTeamId) ?? null : null
    const chase =
      row.soChaseTeamId !== null ? teams.get(row.soChaseTeamId) ?? null : null
    let winner: MatchTeam | null = null

    if (
      first &&
      chase &&
      row.soFirstRuns !== null &&
      row.soChaseRuns !== null &&
      row.soFirstWickets !== null &&
      row.soChaseWickets !== null
    ) {
      if (row.soChaseRuns > row.soFirstRuns) winner = chase
      else if (row.soFirstRuns > row.soChaseRuns) winner = first
      else if (row.soChaseWickets < row.soFirstWickets) winner = chase
      else if (row.soFirstWickets < row.soChaseWickets) winner = first
    }

    if (winner) {
      let tail = `after ${row.soCount} Super Overs`
      if (row.soCount === 1) tail = 'the Super Over'
      else if (row.soCount === 2) tail = 'the second Super Over'

      return {
        resultType: 'tie',
        result: `Match tied; ${winner.name} won ${tail}`,
        winner,
        superOverCount: row.soCount,
      }
    }

    return {
      resultType: 'tie',
      result: 'Match tied',
      winner: null,
      superOverCount: row.soCount,
    }
  }

  return {
    resultType: 'no result',
    result: 'No result',
    winner: null,
    superOverCount: 0,
  }
}

async function loadOutcomes(ids: number[]) {
  const map = new Map<number, MatchOutcome>()
  if (ids.length === 0) return map

  const mainIds = Prisma.join(ids)
  const superIds = Prisma.join(ids)

  const rows = await prisma.$queryRaw<OutcomeRow[]>(Prisma.sql`
    WITH main AS (
      SELECT d."matchId", d.inning,
             max(d."battingTeamId")::int AS team_id,
             sum(d."totalRuns")::int AS runs,
             max(d."cumWickets")::int AS wickets
      FROM deliveries d
      WHERE NOT d."isSuperOver" AND d."matchId" IN (${mainIds})
      GROUP BY d."matchId", d.inning
    ),
    so AS (
      SELECT d."matchId", d.inning,
             max(d."battingTeamId")::int AS team_id,
             sum(d."totalRuns")::int AS runs,
             max(d."cumWickets")::int AS wickets
      FROM deliveries d
      WHERE d."isSuperOver" AND d."matchId" IN (${superIds})
      GROUP BY d."matchId", d.inning
    ),
    so_final AS (
      SELECT s."matchId",
             count(*)::int AS so_innings,
             max(s.inning)::int AS last_inning
      FROM so s
      GROUP BY s."matchId"
    ),
    so_pair AS (
      SELECT f."matchId", f.so_innings,
             max(s.team_id) FILTER (WHERE s.inning = f.last_inning - 1) AS first_id,
             max(s.runs) FILTER (WHERE s.inning = f.last_inning - 1) AS first_runs,
             max(s.wickets) FILTER (WHERE s.inning = f.last_inning - 1) AS first_wk,
             max(s.team_id) FILTER (WHERE s.inning = f.last_inning) AS chase_id,
             max(s.runs) FILTER (WHERE s.inning = f.last_inning) AS chase_runs,
             max(s.wickets) FILTER (WHERE s.inning = f.last_inning) AS chase_wk
      FROM so_final f
      JOIN so s ON s."matchId" = f."matchId"
      GROUP BY f."matchId", f.so_innings
    )
    SELECT
      m.id,
      (COALESCE(p.so_innings, 0) / 2)::int AS "soCount",
      m."winnerId" AS "winnerId",
      t1.id AS "team1Id", t1.name AS "team1Name", t1."shortName" AS "team1Short",
      t2.id AS "team2Id", t2.name AS "team2Name", t2."shortName" AS "team2Short",
      i1.team_id AS "inn1TeamId", i1.runs AS "inn1Runs", i1.wickets AS "inn1Wickets",
      i2.team_id AS "inn2TeamId", i2.runs AS "inn2Runs", i2.wickets AS "inn2Wickets",
      p.first_id AS "soFirstTeamId", p.first_runs AS "soFirstRuns", p.first_wk AS "soFirstWickets",
      p.chase_id AS "soChaseTeamId", p.chase_runs AS "soChaseRuns", p.chase_wk AS "soChaseWickets"
    FROM matches m
    JOIN teams t1 ON t1.id = m."team1Id"
    JOIN teams t2 ON t2.id = m."team2Id"
    LEFT JOIN main i1 ON i1."matchId" = m.id AND i1.inning = 1
    LEFT JOIN main i2 ON i2."matchId" = m.id AND i2.inning = 2
    LEFT JOIN so_pair p ON p."matchId" = m.id
    WHERE m.id IN (${Prisma.join(ids)})
  `)

  for (const row of rows) map.set(row.id, describeOutcome(row))
  return map
}

export async function listMatches(options: {
  season?: number
  teamId?: number
  page: number
  pageSize: number
}): Promise<MatchListResult> {
  const where: Prisma.MatchWhereInput = {
    ...(options.season !== undefined ? { season: options.season } : {}),
    ...(options.teamId !== undefined
      ? { OR: [{ team1Id: options.teamId }, { team2Id: options.teamId }] }
      : {}),
  }

  const [total, rows] = await Promise.all([
    prisma.match.count({ where }),
    prisma.match.findMany({
      where,
      select: {
        id: true,
        date: true,
        season: true,
        venue: { select: { name: true } },
        team1: { select: { id: true, name: true, shortName: true } },
        team2: { select: { id: true, name: true, shortName: true } },
      },
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      skip: (options.page - 1) * options.pageSize,
      take: options.pageSize,
    }),
  ])

  const outcomes = await loadOutcomes(rows.map((row) => row.id))

  return {
    page: options.page,
    pageSize: options.pageSize,
    total,
    totalPages: Math.ceil(total / options.pageSize),
    data: rows.map((row) => {
      const outcome = outcomes.get(row.id)
      return {
        id: row.id,
        date: isoDate(row.date),
        season: row.season,
        venue: row.venue.name,
        team1: row.team1,
        team2: row.team2,
        result: outcome?.result ?? 'No result',
        resultType: outcome?.resultType ?? 'no result',
      }
    }),
  }
}

export async function getMatchDetail(id: number): Promise<MatchDetail | null> {
  const match = await prisma.match.findUnique({
    where: { id },
    select: {
      id: true,
      date: true,
      season: true,
      tossDecision: true,
      venue: { select: { id: true, name: true, city: true } },
      team1: { select: { id: true, name: true, shortName: true } },
      team2: { select: { id: true, name: true, shortName: true } },
      tossWinner: { select: { id: true, name: true, shortName: true } },
    },
  })

  if (!match) return null

  const [deliveries, outcomes] = await Promise.all([
    prisma.delivery.findMany({
      where: { matchId: id },
      select: {
        id: true,
        inning: true,
        isSuperOver: true,
        over: true,
        ballInOver: true,
        battingTeamId: true,
        batter: { select: { name: true } },
        bowler: { select: { name: true } },
        batRuns: true,
        totalRuns: true,
        extras: true,
        isLegal: true,
        isWide: true,
        isNoBall: true,
        isWicket: true,
        wicketKind: true,
        cumRuns: true,
        cumWickets: true,
      },
      orderBy: { id: 'asc' },
    }),
    loadOutcomes([id]),
  ])

  const teams = new Map<number, MatchTeam>([
    [match.team1.id, match.team1],
    [match.team2.id, match.team2],
  ])

  type InningsDraft = {
    inning: number
    isSuperOver: boolean
    team: MatchTeam
    runs: number
    wickets: number
    legalBalls: number
    overs: MatchOver[]
    deliveries: MatchBall[]
  }

  const byKey = new Map<string, InningsDraft>()
  const order: InningsDraft[] = []

  for (const delivery of deliveries) {
    const key = `${delivery.isSuperOver ? 'so' : 'main'}-${delivery.inning}`
    let entry = byKey.get(key)

    if (!entry) {
      entry = {
        inning: delivery.inning,
        isSuperOver: delivery.isSuperOver,
        team: teams.get(delivery.battingTeamId) ?? {
          id: delivery.battingTeamId,
          name: 'Unknown team',
          shortName: 'TBD',
        },
        runs: 0,
        wickets: 0,
        legalBalls: 0,
        overs: [],
        deliveries: [],
      }
      byKey.set(key, entry)
      order.push(entry)
    }

    entry.deliveries.push({
      id: delivery.id,
      over: delivery.over,
      ballInOver: delivery.ballInOver,
      batter: delivery.batter.name,
      bowler: delivery.bowler.name,
      batRuns: delivery.batRuns,
      totalRuns: delivery.totalRuns,
      extras: delivery.extras,
      isLegal: delivery.isLegal,
      isWide: delivery.isWide,
      isNoBall: delivery.isNoBall,
      isWicket: delivery.isWicket,
      wicketKind: delivery.wicketKind,
      cumRuns: delivery.cumRuns,
      cumWickets: delivery.cumWickets,
    })

    entry.runs += delivery.totalRuns
    if (delivery.isLegal) entry.legalBalls += 1
    entry.wickets = Math.max(entry.wickets, delivery.cumWickets)

    const lastOver = entry.overs[entry.overs.length - 1]
    if (!lastOver || lastOver.over !== delivery.over) {
      entry.overs.push({
        over: delivery.over,
        runs: delivery.totalRuns,
        wickets: delivery.isWicket ? 1 : 0,
        cumRuns: delivery.cumRuns,
        cumWickets: delivery.cumWickets,
      })
    } else {
      lastOver.runs += delivery.totalRuns
      if (delivery.isWicket) lastOver.wickets += 1
      lastOver.cumRuns = delivery.cumRuns
      lastOver.cumWickets = delivery.cumWickets
    }
  }

  const superOverPairs = order.reduce(
    (max, entry) =>
      entry.isSuperOver
        ? Math.max(max, Math.floor((entry.inning - 1) / 2) + 1)
        : max,
    0,
  )

  let mainCount = 0
  const innings: MatchInnings[] = order.map((entry) => {
    let label: string

    if (!entry.isSuperOver) {
      mainCount += 1
      label =
        mainCount === 1
          ? '1st innings'
          : mainCount === 2
            ? '2nd innings'
            : `Innings ${mainCount}`
    } else {
      const pair = Math.floor((entry.inning - 1) / 2) + 1
      label = superOverPairs > 1 ? `Super Over ${pair}` : 'Super Over'
    }

    return { ...entry, label }
  })

  const fallback: MatchOutcome = {
    resultType: 'no result',
    result: 'No result',
    winner: null,
    superOverCount: superOverPairs,
  }
  const outcome = outcomes.get(id) ?? fallback

  return {
    id: match.id,
    date: isoDate(match.date),
    season: match.season,
    venue: match.venue,
    team1: match.team1,
    team2: match.team2,
    toss: match.tossWinner
      ? { winner: match.tossWinner, decision: match.tossDecision }
      : null,
    resultType: outcome.resultType,
    result: outcome.result,
    winner: outcome.winner,
    superOverCount: outcome.superOverCount,
    innings,
  }
}