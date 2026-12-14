import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { prisma } from '../lib/prisma.js'

type RawMatch = {
  id: string
  date: string
  venue: string
  teams: string[]
  winner: string | null
  tossWinner: string | null
  tossDecision: string | null
  resultType: string | null
}

type RawDelivery = {
  matchId: string
  date: string
  season: number
  venue: string
  battingTeam: string
  bowlingTeam: string
  inning: number
  over: number
  legal: boolean
  isWide: boolean
  isNoBall: boolean
  batter: string
  bowler: string
  batRuns: number
  extras: number
  totalRuns: number
  isWicket: boolean
  wicketKind: string | null
  playerOut: string | null
  cumRuns: number
  cumWickets: number
  ballsLeft: number
  target: number | null
  phase: string
  isSuperOver: boolean
}

type Data = {
  matches: RawMatch[]
  deliveries: RawDelivery[]
}

const CANONICAL_TEAMS: Record<string, { name: string; shortName: string }> = {
  'Chennai Super Kings': { name: 'Chennai Super Kings', shortName: 'CSK' },
  'Mumbai Indians': { name: 'Mumbai Indians', shortName: 'MI' },
  'Kolkata Knight Riders': { name: 'Kolkata Knight Riders', shortName: 'KKR' },
  'Rajasthan Royals': { name: 'Rajasthan Royals', shortName: 'RR' },
  'Royal Challengers Bangalore': { name: 'Royal Challengers Bengaluru', shortName: 'RCB' },
  'Royal Challengers Bengaluru': { name: 'Royal Challengers Bengaluru', shortName: 'RCB' },
  'Delhi Daredevils': { name: 'Delhi Capitals', shortName: 'DC' },
  'Delhi Capitals': { name: 'Delhi Capitals', shortName: 'DC' },
  'Kings XI Punjab': { name: 'Punjab Kings', shortName: 'PBKS' },
  'Punjab Kings': { name: 'Punjab Kings', shortName: 'PBKS' },
  'Sunrisers Hyderabad': { name: 'Sunrisers Hyderabad', shortName: 'SRH' },
  'Deccan Chargers': { name: 'Deccan Chargers', shortName: 'DCH' },
  'Gujarat Titans': { name: 'Gujarat Titans', shortName: 'GT' },
  'Gujarat Lions': { name: 'Gujarat Lions', shortName: 'GL' },
  'Lucknow Super Giants': { name: 'Lucknow Super Giants', shortName: 'LSG' },
  'Kochi Tuskers Kerala': { name: 'Kochi Tuskers Kerala', shortName: 'KTK' },
  'Pune Warriors': { name: 'Pune Warriors', shortName: 'PWI' },
  'Rising Pune Supergiant': { name: 'Rising Pune Supergiant', shortName: 'RPS' },
  'Rising Pune Supergiants': { name: 'Rising Pune Supergiant', shortName: 'RPS' },
}

function canonicalTeam(raw: string) {
  const team = CANONICAL_TEAMS[raw]
  if (!team) throw new Error(`Unknown team name: ${raw}`)
  return team
}

const VENUE_CANONICAL: Record<string, string> = {
  'M Chinnaswamy Stadium, Bangalore': 'M Chinnaswamy Stadium, Bengaluru',
  'Feroz Shah Kotla, Delhi': 'Arun Jaitley Stadium, Delhi',
  'Arun Jaitley Stadium': 'Arun Jaitley Stadium, Delhi',
  'Punjab Cricket Association Stadium, Mohali, Chandigarh':
    'Punjab Cricket Association IS Bindra Stadium, Mohali, Chandigarh',
  'Sardar Patel Stadium, Motera, Ahmedabad': 'Narendra Modi Stadium, Ahmedabad',
  'Subrata Roy Sahara Stadium, Pune':
    'Maharashtra Cricket Association Stadium, Pune',
}

function canonicalVenue(raw: string): string {
  return VENUE_CANONICAL[raw] ?? raw
}

function venueCity(rawVenue: string): string | null {
  const parts = rawVenue.split(',').map((part) => part.trim()).filter(Boolean)
  return parts.length > 1 ? parts[parts.length - 1] : null
}

const PHASE_MAP = {
  powerplay: 'POWERPLAY',
  middle: 'MIDDLE',
  death: 'DEATH',
  superover: 'SUPEROVER',
} as const

type PhaseValue = (typeof PHASE_MAP)[keyof typeof PHASE_MAP]

function phaseOf(raw: string): PhaseValue {
  const phase = PHASE_MAP[raw as keyof typeof PHASE_MAP]
  if (!phase) throw new Error(`Unknown phase: ${raw}`)
  return phase
}

function must<T>(value: T | undefined, message: string): T {
  if (value === undefined) throw new Error(message)
  return value
}

async function main() {
  const data = JSON.parse(readFileSync(resolve('data/ipl.json'), 'utf8')) as Data


  // Derived tables are rebuilt on every seed run.
await prisma.delivery.deleteMany()
await prisma.match.deleteMany()
console.log('Cleared matches and deliveries')


  // ---------- 1. Teams ----------
  const mappedTeams = data.matches.flatMap((m) => m.teams.map(canonicalTeam))
  const uniqueTeams = [...new Map(mappedTeams.map((t) => [t.name, t] as const)).values()]

  await prisma.team.createMany({ data: uniqueTeams, skipDuplicates: true })
  console.log(`Teams inserted/kept: ${uniqueTeams.length}`)

  // ---------- 2. Venues ----------
  await prisma.venue.deleteMany()

const venueNames = [...new Set(data.matches.map((m) => canonicalVenue(m.venue)))]

await prisma.venue.createMany({
  data: venueNames.map((name) => ({ name, city: venueCity(name) })),
  skipDuplicates: true,
})
  console.log(`Venues inserted/kept: ${venueNames.length}`)

  // ---------- 3. Players ----------
  const playerNames = new Set<string>()
  for (const d of data.deliveries) {
    playerNames.add(d.batter)
    playerNames.add(d.bowler)
  }

  await prisma.player.createMany({
    data: [...playerNames].map((name) => ({ name })),
    skipDuplicates: true,
  })
  console.log(`Players inserted/kept: ${playerNames.size}`)

  // ---------- 4. Matches ----------
  const teamRows = await prisma.team.findMany()
  const teamIdByName = new Map(teamRows.map((t) => [t.name, t.id]))

  const venueRows = await prisma.venue.findMany()
  const venueIdByName = new Map(venueRows.map((v) => [v.name, v.id]))

  const matchRows = data.matches.map((m) => {
    const [rawTeam1, rawTeam2] = m.teams
    const team1 = canonicalTeam(rawTeam1)
    const team2 = canonicalTeam(rawTeam2)

    const team1Id = teamIdByName.get(team1.name)
    const team2Id = teamIdByName.get(team2.name)
   const venueId = venueIdByName.get(canonicalVenue(m.venue))

    if (!team1Id || !team2Id) throw new Error(`Missing team for match ${m.id}`)
    if (!venueId) throw new Error(`Missing venue for match ${m.id}: ${m.venue}`)

    const winnerId = m.winner
      ? teamIdByName.get(canonicalTeam(m.winner).name) ?? null
      : null
    const tossWinnerId = m.tossWinner
      ? teamIdByName.get(canonicalTeam(m.tossWinner).name) ?? null
      : null

    return {
      cricsheetId: m.id,
      date: new Date(m.date),
      season: new Date(m.date).getFullYear(),
      venueId,
      team1Id,
      team2Id,
      winnerId,
      tossWinnerId,
      tossDecision: m.tossDecision,
      resultType: m.resultType,
    }
  })

  await prisma.match.createMany({ data: matchRows, skipDuplicates: true })
  console.log(`Matches inserted/kept: ${matchRows.length}`)

  // ---------- 5. Deliveries ----------
  const playerRows = await prisma.player.findMany({
    select: { id: true, name: true },
  })
  const playerIdByName = new Map(playerRows.map((p) => [p.name, p.id]))

  const matchIdRows = await prisma.match.findMany({
    select: { id: true, cricsheetId: true },
  })
  const matchIdByCricsheetId = new Map(matchIdRows.map((m) => [m.cricsheetId, m.id]))

  

  const ballCounters = new Map<string, number>()
  const CHUNK_SIZE = 2000
  let inserted = 0

  for (let start = 0; start < data.deliveries.length; start += CHUNK_SIZE) {
    const slice = data.deliveries.slice(start, start + CHUNK_SIZE)

    const rows = slice.map((d) => {
      const matchId = must(matchIdByCricsheetId.get(d.matchId), `Missing match: ${d.matchId}`)
      const venueId = must(
  venueIdByName.get(canonicalVenue(d.venue)),
  `Missing venue: ${d.venue}`,
)
      const battingTeamId = must(
        teamIdByName.get(canonicalTeam(d.battingTeam).name),
        `Missing batting team: ${d.battingTeam}`,
      )
      const bowlingTeamId = must(
        teamIdByName.get(canonicalTeam(d.bowlingTeam).name),
        `Missing bowling team: ${d.bowlingTeam}`,
      )
      const batterId = must(playerIdByName.get(d.batter), `Missing batter: ${d.batter}`)
      const bowlerId = must(playerIdByName.get(d.bowler), `Missing bowler: ${d.bowler}`)

      const ballKey = `${d.matchId}|${d.isSuperOver}|${d.inning}|${d.over}`
      const ballInOver = (ballCounters.get(ballKey) ?? 0) + 1
      ballCounters.set(ballKey, ballInOver)

      return {
        matchId,
        season: new Date(d.date).getFullYear(),
        venueId,
        battingTeamId,
        bowlingTeamId,
        inning: d.inning,
        isSuperOver: d.isSuperOver,
        over: d.over,
        ballInOver,
        batterId,
        bowlerId,
        batRuns: d.batRuns,
        extras: d.extras,
        totalRuns: d.totalRuns,
        isLegal: d.legal,
        isWide: d.isWide,
        isNoBall: d.isNoBall,
        isWicket: d.isWicket,
        wicketKind: d.wicketKind,
        isBatterOut:
          d.isWicket && d.playerOut === d.batter && d.wicketKind !== 'retired hurt',
        cumRuns: d.cumRuns,
        cumWickets: d.cumWickets,
        ballsLeft: d.ballsLeft,
        target: d.target,
        phase: phaseOf(d.phase),
      }
    })

    await prisma.delivery.createMany({ data: rows })
    inserted += rows.length

    if (inserted % 20000 === 0 || inserted === data.deliveries.length) {
      console.log(`Deliveries: ${inserted.toLocaleString()}/${data.deliveries.length.toLocaleString()}`)
    }
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })