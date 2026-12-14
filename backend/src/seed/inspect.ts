import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const file = resolve('data/ipl.json')
console.log('Reading:', file)

const data = JSON.parse(readFileSync(file, 'utf8')) as {
  matches: Array<{ id: string; date: string; season: number; teams: string[] }>
  deliveries: Array<{ matchId: string; batter: string; bowler: string }>
}

// Season should come from the DATE, not Cricsheet's raw season field.
const seasons = [...new Set(data.matches.map((m) => new Date(m.date).getFullYear()))].sort()

const rawTeams = [...new Set(data.matches.flatMap((m) => m.teams))].sort()

const players = new Set<string>()
for (const d of data.deliveries) {
  players.add(d.batter)
  players.add(d.bowler)
}

console.log({
  matches: data.matches.length,
  deliveries: data.deliveries.length,
  seasons,
  rawTeamNames: rawTeams.length,
  players: players.size,
})