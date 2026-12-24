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

export type PlayerSpan = {
  firstSeason: number
  lastSeason: number
  seasons: number
}

export type PlayerProfile = {
  player: PlayerSummary
  batting: BattingStats | null
  bowling: BowlingStats | null
  span: PlayerSpan | null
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

  const [batting, bowling, spanRows] = await Promise.all([
    missingToNull(getBattingStats(player.id, filter), 'No batting data'),
    missingToNull(getBowlingStats(player.id, filter), 'No bowling data'),
    // Seasons in which this player appeared as batter or bowler.
    // Every player in the dataset has at least one delivery.
    prisma.$queryRaw<PlayerSpan[]>`
      SELECT min("season")::int AS "firstSeason",
             max("season")::int AS "lastSeason",
             count(DISTINCT "season")::int AS "seasons"
      FROM deliveries
      WHERE "batterId" = ${player.id} OR "bowlerId" = ${player.id}
    `,
  ])

  return { player, batting, bowling, span: spanRows[0] ?? null }
}