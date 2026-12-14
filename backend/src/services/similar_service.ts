import { prisma } from '../lib/prisma.js'
import {
  getSimilarBatters,
  getSimilarBowlers,
  type SimilarOptions,
  type SimilarPlayer,
} from '../analytics/similar.js'
import type { BattingStats, BowlingStats } from '../analytics/metrics.js'

type PlayerRef = { id: number; name: string }

export type SimilarResult<Stats> =
  | { kind: 'ok'; player: PlayerRef; cohort: number; rows: SimilarPlayer<Stats>[] }
  | { kind: 'no-player' }
  | { kind: 'no-data'; player: PlayerRef }

async function findPlayer(id: number): Promise<PlayerRef | null> {
  return prisma.player.findUnique({
    where: { id },
    select: { id: true, name: true },
  })
}

export async function listSimilarBatters(
  id: number,
  options: SimilarOptions,
): Promise<SimilarResult<BattingStats>> {
  const player = await findPlayer(id)
  if (!player) return { kind: 'no-player' }

  const result = await getSimilarBatters(id, options)
  if (!result) return { kind: 'no-data', player }

  return { kind: 'ok', player, cohort: result.cohort, rows: result.rows }
}

export async function listSimilarBowlers(
  id: number,
  options: SimilarOptions,
): Promise<SimilarResult<BowlingStats>> {
  const player = await findPlayer(id)
  if (!player) return { kind: 'no-player' }

  const result = await getSimilarBowlers(id, options)
  if (!result) return { kind: 'no-data', player }

  return { kind: 'ok', player, cohort: result.cohort, rows: result.rows }
}