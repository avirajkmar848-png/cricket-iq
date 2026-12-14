import { prisma } from '../lib/prisma.js'
import {
  getBatterVsBowlers,
  getBowlerVsBatters,
  getHeadToHead,
  type MatchupFilter,
  type MatchupOptions,
} from '../analytics/matchups.js'

async function findPlayerIdName(id: number) {
  return prisma.player.findUnique({
    where: { id },
    select: { id: true, name: true },
  })
}

export async function listBowlersFaced(
  id: number,
  filter: MatchupFilter,
  options: MatchupOptions,
) {
  const player = await findPlayerIdName(id)
  if (!player) return null

  const rows = await getBatterVsBowlers(player.name, filter, options)
  return { player, rows }
}

export async function listBattersFaced(
  id: number,
  filter: MatchupFilter,
  options: MatchupOptions,
) {
  const player = await findPlayerIdName(id)
  if (!player) return null

  const rows = await getBowlerVsBatters(player.name, filter, options)
  return { player, rows }
}

export async function getHeadToHeadByIds(
  batterId: number,
  bowlerId: number,
  filter: MatchupFilter,
) {
  const [batter, bowler] = await Promise.all([
    findPlayerIdName(batterId),
    findPlayerIdName(bowlerId),
  ])

  if (!batter || !bowler) return null

  const data = await getHeadToHead(batter.name, bowler.name, filter)
  return { batter, bowler, data }
}