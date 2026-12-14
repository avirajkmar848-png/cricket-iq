import { prisma } from '../lib/prisma.js'

export type PlayerSummary = {
  id: number
  name: string
  country: string | null
  role: string | null
  battingHand: 'RIGHT' | 'LEFT' | 'UNKNOWN'
  bowlingType: 'PACE' | 'SPIN' | 'UNKNOWN'
  isWicketkeeper: boolean
}

const SUMMARY_SELECT = {
  id: true,
  name: true,
  country: true,
  role: true,
  battingHand: true,
  bowlingType: true,
  isWicketkeeper: true,
} as const

const WORD_SPLIT = /[\s-]+/

/**
 * Lower is better.
 * 0 = full name starts with the term
 * 1 = a word equals the term      ("kohli")
 * 2 = a word starts with the term ("kohl" -> Kohli, Kohler)
 * 3 = appears somewhere else
 */
function matchRank(name: string, needle: string): number {
  const lower = name.toLowerCase()

  if (lower.startsWith(needle)) return 0

  const words = lower.split(WORD_SPLIT)

  if (words.includes(needle)) return 1
  if (words.some((word) => word.startsWith(needle))) return 2
  return 3
}

/** Shortest word that starts with the term, so "kohli" outranks "kohler". */
function matchedWordLength(name: string, needle: string): number {
  const words = name
    .toLowerCase()
    .split(WORD_SPLIT)
    .filter((word) => word.startsWith(needle))

  return words.length ? Math.min(...words.map((word) => word.length)) : Number.MAX_SAFE_INTEGER
}

function byRelevance(needle: string) {
  return (a: PlayerSummary, b: PlayerSummary) => {
    const rank = matchRank(a.name, needle) - matchRank(b.name, needle)
    if (rank !== 0) return rank

    const size = matchedWordLength(a.name, needle) - matchedWordLength(b.name, needle)
    if (size !== 0) return size

    return a.name.localeCompare(b.name)
  }
}

export async function searchPlayers(
  term: string,
  limit = 10,
): Promise<PlayerSummary[]> {
  const needle = term.trim().toLowerCase()
  if (needle.length < 2) return []

  // No `take` here on purpose: 806 players total, and we want to rank
  // every match rather than the first N alphabetically. Revisit if the
  // player table ever reaches the tens of thousands.
  const rows = await prisma.player.findMany({
    where: { name: { contains: needle, mode: 'insensitive' } },
    select: SUMMARY_SELECT,
  })

  return rows.sort(byRelevance(needle)).slice(0, limit)
}

export async function getPlayer(name: string): Promise<PlayerSummary> {
  const player = await prisma.player.findUnique({
    where: { name },
    select: SUMMARY_SELECT,
  })

  if (!player) throw new Error(`Player not found: "${name}"`)
  return player
}