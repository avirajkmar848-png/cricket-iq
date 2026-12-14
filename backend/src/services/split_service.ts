import { prisma } from '../lib/prisma.js'
import type { StatsFilter } from '../analytics/metrics.js'
import {
  getBattingSplit,
  getBowlingSplit,
  type BattingDimension,
  type BowlingDimension,
} from '../analytics/splits.js'


async function findPlayerIdName(id: number) {
  return prisma.player.findUnique({
    where: { id },
    select: { id: true, name: true },
  })
}

export async function getPlayerBattingSplits(
  id: number,
  dimension: BattingDimension,
  filter: StatsFilter,
) {
  const player = await findPlayerIdName(id)
  if (!player) return null

  const rows = await getBattingSplit(player.name, dimension, filter)
  return { player, rows }
}

export async function getPlayerBowlingSplits(
  id: number,
  dimension: BowlingDimension,
  filter: StatsFilter,
) {
  const player = await findPlayerIdName(id)
  if (!player) return null

  const rows = await getBowlingSplit(player.name, dimension, filter)
  return { player, rows }
}