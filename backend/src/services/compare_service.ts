import { prisma } from '../lib/prisma.js'
import { compareBatting, compareBowling } from '../analytics/comparison.js'
import type { StatsFilter } from '../analytics/metrics.js'
import { getRadarComparison, type RadarDiscipline } from '../analytics/radar.js'

async function findPlayerIdName(id: number) {
  return prisma.player.findUnique({
    where: { id },
    select: { id: true, name: true },
  })
}

export async function compareBattingByIds(
  aId: number,
  bId: number,
  filter: StatsFilter,
) {
  const [a, b] = await Promise.all([
    findPlayerIdName(aId),
    findPlayerIdName(bId),
  ])

  if (!a || !b) return null

  const result = await compareBatting(a, b, filter)
  return {
    a: { id: a.id, name: a.name, stats: result.a.stats },
    b: { id: b.id, name: b.name, stats: result.b.stats },
    leaders: result.leaders,
  }
}

export async function compareBowlingByIds(
  aId: number,
  bId: number,
  filter: StatsFilter,
) {
  const [a, b] = await Promise.all([
    findPlayerIdName(aId),
    findPlayerIdName(bId),
  ])

  if (!a || !b) return null

  const result = await compareBowling(a, b, filter)
  return {
    a: { id: a.id, name: a.name, stats: result.a.stats },
    b: { id: b.id, name: b.name, stats: result.b.stats },
    leaders: result.leaders,
  }
}

export async function compareRadarByIds(
  aId: number,
  bId: number,
  discipline: RadarDiscipline,
  filter: StatsFilter,
) {
  const [a, b] = await Promise.all([
    findPlayerIdName(aId),
    findPlayerIdName(bId),
  ])

  if (!a || !b) return null

  return getRadarComparison(a, b, discipline, filter)
}