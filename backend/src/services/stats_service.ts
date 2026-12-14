import { prisma } from '../lib/prisma.js'
import {
  getBattingStats,
  getBowlingStats,
  type BattingStats,
  type BowlingStats,
  type StatsFilter,
} from '../analytics/metrics.js'
import { searchPlayers, type PlayerSummary } from '../analytics/players.js'

export { searchPlayers }

export type PlayerProfile = {
  player: PlayerSummary
  batting: BattingStats | null
  bowling: BowlingStats | null
}

export const PLAYER_FIELDS = {
  id: true,
  name: true,
  country: true,
  role: true,
  battingHand: true,
  bowlingType: true,
  isWicketkeeper: true,
} as const

/**
 * The analytics functions throw a "No ... data found" error when a
 * player has nothing in that discipline. Turn exactly that case into
 * null; let real failures (DB down, bad SQL) propagate.
 */
async function missingToNull<T>(promise: Promise<T>, prefix: string): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    if (error instanceof Error && error.message.startsWith(prefix)) return null
    throw error
  }
}

export async function getPlayerProfile(
  id: number,
  filter: StatsFilter,
): Promise<PlayerProfile | null> {
  const player = await prisma.player.findUnique({
    where: { id },
    select: PLAYER_FIELDS,
  })

  if (!player) return null

  const [batting, bowling] = await Promise.all([
    missingToNull(getBattingStats(player.name, filter), 'No batting data'),
    missingToNull(getBowlingStats(player.name, filter), 'No bowling data'),
  ])

  return { player, batting, bowling }
}