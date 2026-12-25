import { prisma } from '../lib/prisma.js'
import {
  getBattingStats,
  getBowlingStats,
  type BattingStats,
  type BowlingStats,
  type StatsFilter,
} from '../analytics/metrics.js'
import { searchPlayers, type PlayerSummary } from '../analytics/players.js'
import { getBattingBySeason, getBowlingBySeason } from '../analytics/career.js'

export { searchPlayers }

export type PlayerSpan = {
  firstSeason: number
  lastSeason: number
  seasons: number
}

export type PlayerSeason = {
  season: number
  batting: BattingStats | null
  bowling: BowlingStats | null
}

export type PlayerProfile = {
  player: PlayerSummary
  batting: BattingStats | null
  bowling: BowlingStats | null
  span: PlayerSpan | null
  seasons: PlayerSeason[]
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

  const [batting, bowling, battingSeasons, bowlingSeasons] = await Promise.all([
    missingToNull(getBattingStats(player.id, filter), 'No batting data'),
    missingToNull(getBowlingStats(player.id, filter), 'No bowling data'),
    getBattingBySeason(player.id),
    getBowlingBySeason(player.id),
  ])

  // Merge both disciplines into one ordered row per season.
  const bySeason = new Map<number, PlayerSeason>()
  for (const { season, stats } of battingSeasons) {
    bySeason.set(season, { season, batting: stats, bowling: null })
  }
  for (const { season, stats } of bowlingSeasons) {
    const entry = bySeason.get(season) ?? { season, batting: null, bowling: null }
    entry.bowling = stats
    bySeason.set(season, entry)
  }

  const seasons = [...bySeason.values()].sort((a, b) => a.season - b.season)

  // The span is now derived from the same rows, so the header and the
  // chart can never disagree about which seasons exist.
  const span: PlayerSpan | null = seasons.length
    ? {
        firstSeason: seasons[0].season,
        lastSeason: seasons[seasons.length - 1].season,
        seasons: seasons.length,
      }
    : null

  return { player, batting, bowling, span, seasons }
}