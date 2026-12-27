import { prisma } from '../lib/prisma.js'
import {
  toBattingStats,
  toBowlingStats,
  type BattingStats,
  type BowlingStats,
} from './metrics.js'

export type SimilarOptions = {
  season?: number
  minBalls?: number
  limit?: number
}

export type SimilarPlayer<Stats> = {
  id: number
  name: string
  score: number
  balls: number
  traits: string[]
  stats: Stats
}

export type SimilarCohort<Stats> = {
  cohort: number
  rows: SimilarPlayer<Stats>[]
}

/**
 * What "similar" means. Bugs here are invisible in the output, so the
 * list is explicit and ordered by how much each trait matters.
 */
type Feature = { key: string; label: string; weight: number; explain?: boolean }
const BATTING_FEATURES: Feature[] = [
  { key: 'sr', label: 'Strike rate', weight: 2 },
  { key: 'average', label: 'Average', weight: 2 },
  { key: 'boundary', label: 'Boundary scoring', weight: 2 },
  { key: 'sixRate', label: 'Six hitting', weight: 1 },
  { key: 'dotRate', label: 'Dot-ball rate', weight: 1 },
    { key: 'powerplay', label: 'Powerplay usage', weight: 1, explain: false },
  { key: 'death', label: 'Death-overs usage', weight: 1, explain: false },
  { key: 'volume', label: 'Career volume', weight: 0.5, explain: false },
]

const BOWLING_FEATURES: Feature[] = [
  { key: 'economy', label: 'Economy', weight: 2 },
  { key: 'average', label: 'Bowling average', weight: 2 },
  { key: 'wicketRate', label: 'Wicket rate', weight: 2 },
  { key: 'dotRate', label: 'Dot-ball rate', weight: 1 },
  { key: 'boundary', label: 'Boundary conceded', weight: 1 },
  { key: 'powerplay', label: 'Powerplay usage', weight: 1 },
  { key: 'death', label: 'Death-overs usage', weight: 1 },
  { key: 'volume', label: 'Career volume', weight: 0.5 },
]

type BattingCohortRow = {
  id: number
  name: string
  matches: number
  balls: number
  runs: number
  outs: number
  fours: number
  sixes: number
  dots: number
  powerplay: number
  death: number
}

type BowlingCohortRow = {
  id: number
  name: string
  matches: number
  balls: number
  runs: number
  wickets: number
  dots: number
  fours: number
  sixes: number
  powerplay: number
  death: number
}

function per100(count: number, balls: number) {
  return balls ? (count / balls) * 100 : 0
}

function battingVector(row: BattingCohortRow): Record<string, number> {
  return {
    sr: per100(row.runs, row.balls),
    // Same formula as toBattingStats, so the similarity never disagrees
    // with the number printed on the player's card.
    average: row.outs ? row.runs / row.outs : row.runs,
    boundary: per100(row.fours * 4 + row.sixes * 6, row.balls),
    sixRate: per100(row.sixes, row.balls),
    dotRate: per100(row.dots, row.balls),
    powerplay: per100(row.powerplay, row.balls),
    death: per100(row.death, row.balls),
    volume: Math.log(Math.max(row.balls, 1)),
  }
}

function bowlingVector(row: BowlingCohortRow): Record<string, number> {
  return {
    economy: row.balls ? row.runs / (row.balls / 6) : 0,
    average: row.wickets ? row.runs / row.wickets : 0,
    wicketRate: per100(row.wickets, row.balls),
    dotRate: per100(row.dots, row.balls),
    boundary: per100(row.fours * 4 + row.sixes * 6, row.balls),
    powerplay: per100(row.powerplay, row.balls),
    death: per100(row.death, row.balls),
    volume: Math.log(Math.max(row.balls, 1)),
  }
}

type Normaliser = Map<string, { mean: number; sd: number }>

/** Mean and spread per feature, across the whole cohort. */
function buildNormaliser(
  vectors: Record<string, number>[],
  features: Feature[],
): Normaliser {
  const result: Normaliser = new Map()

  for (const feature of features) {
    const values = vectors.map((vector) => vector[feature.key])
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    const spread =
      values.length > 1
        ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
          (values.length - 1)
        : 0
    const sd = Math.sqrt(spread)

    // A trait that never varies carries no information, and sd 0 would
    // divide by zero. Treat it as neutral instead.
    result.set(feature.key, { mean, sd: sd > 1e-9 ? sd : 1 })
  }

  return result
}

function standardise(
  value: number,
  feature: Feature,
  normaliser: Normaliser,
): number {
  const { mean, sd } = normaliser.get(feature.key)!
  return (value - mean) / sd
}

function distanceBetween(
  a: Record<string, number>,
  b: Record<string, number>,
  features: Feature[],
  normaliser: Normaliser,
): number {
  let total = 0

  for (const feature of features) {
    const gap =
      standardise(a[feature.key], feature, normaliser) -
      standardise(b[feature.key], feature, normaliser)

    total += feature.weight * gap * gap
  }

  return Math.sqrt(total)
}

/** The traits two players agree on most closely — the "why this match" line. */
function sharedTraits(
  a: Record<string, number>,
  b: Record<string, number>,
  features: Feature[],
  normaliser: Normaliser,
  count = 3,
): string[] {
  return features
    .filter((feature) => feature.explain !== false)
    .map((feature) => ({
      label: feature.label,
      gap: Math.abs(
        standardise(a[feature.key], feature, normaliser) -
          standardise(b[feature.key], feature, normaliser),
      ),
    }))
    .sort((left, right) => left.gap - right.gap)
    .slice(0, count)
    .map((item) => item.label)
}

export async function getSimilarBatters(
  playerId: number,
  options: SimilarOptions = {},
): Promise<SimilarCohort<BattingStats> | null> {
  const season = options.season ?? null
  const minBalls = options.minBalls ?? 500
  const limit = options.limit ?? 5

    const rows = await prisma.$queryRaw<BattingCohortRow[]>`
    WITH per_match AS (
      SELECT
        d."batterId" AS "playerId",
        d."matchId",
        COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
        COALESCE(SUM(d."batRuns"), 0)::int AS "runs",
        COUNT(*) FILTER (WHERE d."isBatterOut")::int AS "outs",
        COUNT(*) FILTER (WHERE d."batRuns" = 4)::int AS "fours",
        COUNT(*) FILTER (WHERE d."batRuns" = 6)::int AS "sixes",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 0)::int AS "dots",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."phase" = 'POWERPLAY')::int AS "powerplay",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."phase" = 'DEATH')::int AS "death"
      FROM deliveries d
      WHERE  (${season}::int IS NULL OR d."season" = ${season}::int)
      AND NOT d."isSuperOver"
      GROUP BY d."batterId", d."matchId"
    ),
    career AS (
      SELECT
        "playerId",
        COUNT(*)::int AS "matches",
        SUM("balls")::int AS "balls",
        SUM("runs")::int AS "runs",
        SUM("outs")::int AS "outs",
        SUM("fours")::int AS "fours",
        SUM("sixes")::int AS "sixes",
        SUM("dots")::int AS "dots",
        SUM("powerplay")::int AS "powerplay",
        SUM("death")::int AS "death"
      FROM per_match
      GROUP BY "playerId"
      HAVING SUM("balls") >= ${minBalls}::int
    )
    SELECT
      p.id::int AS "id",
      p.name AS "name",
      c."matches",
      c."balls",
      c."runs",
      c."outs",
      c."fours",
      c."sixes",
      c."dots",
      c."powerplay",
      c."death"
    FROM career c
    JOIN players p ON p.id = c."playerId"
  `
  const target = rows.find((row) => row.id === playerId)

  // Not in the cohort: either no such player, or too few balls.
  if (!target) return null

  const vectors = new Map(rows.map((row) => [row.id, battingVector(row)]))
  const normaliser = buildNormaliser([...vectors.values()], BATTING_FEATURES)
  const targetVector = vectors.get(target.id)!

  const ranked = rows
    .filter((row) => row.id !== playerId)
    .map((row) => ({
      row,
      distance: distanceBetween(
        targetVector,
        vectors.get(row.id)!,
        BATTING_FEATURES,
        normaliser,
      ),
    }))
    .sort((left, right) => left.distance - right.distance)

  // Score is relative to the least similar player in this cohort, so
  // 100 means "nobody in this group is closer" rather than "identical".
  const scale = Math.max(ranked.length ? ranked[ranked.length - 1].distance : 0, 1)

  return {
    cohort: rows.length,
    rows: ranked.slice(0, limit).map(({ row, distance }) => ({
      id: row.id,
      name: row.name,
      score: Math.round(
        Math.max(0, Math.min(100, (1 - distance / scale) * 100)),
      ),
      balls: row.balls,
      traits: sharedTraits(
        targetVector,
        vectors.get(row.id)!,
        BATTING_FEATURES,
        normaliser,
      ),
      stats: toBattingStats({
        matches: row.matches,
        balls: row.balls,
        runs: row.runs,
        outs: row.outs,
        fours: row.fours,
        sixes: row.sixes,
        dots: row.dots,
      }),
    })),
  }
}

export async function getSimilarBowlers(
  playerId: number,
  options: SimilarOptions = {},
): Promise<SimilarCohort<BowlingStats> | null> {
  const season = options.season ?? null
  const minBalls = options.minBalls ?? 500
  const limit = options.limit ?? 5

    const rows = await prisma.$queryRaw<BowlingCohortRow[]>`
    WITH per_match AS (
      SELECT
        d."bowlerId" AS "playerId",
        d."matchId",
        COUNT(*) FILTER (WHERE d."isLegal")::int AS "balls",
        COALESCE(SUM(d."totalRuns"), 0)::int AS "runs",
        COUNT(*) FILTER (
          WHERE d."isWicket"
            AND d."wicketKind" IS NOT NULL
            AND d."wicketKind" NOT IN (
              'run out',
              'retired out',
              'retired hurt',
              'obstructing the field',
              'timed out'
            )
        )::int AS "wickets",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."totalRuns" = 0)::int AS "dots",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 4)::int AS "fours",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."batRuns" = 6)::int AS "sixes",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."phase" = 'POWERPLAY')::int AS "powerplay",
        COUNT(*) FILTER (WHERE d."isLegal" AND d."phase" = 'DEATH')::int AS "death"
      FROM deliveries d
      WHERE (${season}::int IS NULL OR d."season" = ${season}::int)
      AND NOT d."isSuperOver"
      GROUP BY d."bowlerId", d."matchId"
    ),
    career AS (
      SELECT
        "playerId",
        COUNT(*)::int AS "matches",
        SUM("balls")::int AS "balls",
        SUM("runs")::int AS "runs",
        SUM("wickets")::int AS "wickets",
        SUM("dots")::int AS "dots",
        SUM("fours")::int AS "fours",
        SUM("sixes")::int AS "sixes",
        SUM("powerplay")::int AS "powerplay",
        SUM("death")::int AS "death"
      FROM per_match
      GROUP BY "playerId"
      HAVING SUM("balls") >= ${minBalls}::int
    )
    SELECT
      p.id::int AS "id",
      p.name AS "name",
      c."matches",
      c."balls",
      c."runs",
      c."wickets",
      c."dots",
      c."fours",
      c."sixes",
      c."powerplay",
      c."death"
    FROM career c
    JOIN players p ON p.id = c."playerId"
  `

  const target = rows.find((row) => row.id === playerId)
  if (!target) return null

  const vectors = new Map(rows.map((row) => [row.id, bowlingVector(row)]))
  const normaliser = buildNormaliser([...vectors.values()], BOWLING_FEATURES)
  const targetVector = vectors.get(target.id)!

  const ranked = rows
    .filter((row) => row.id !== playerId)
    .map((row) => ({
      row,
      distance: distanceBetween(
        targetVector,
        vectors.get(row.id)!,
        BOWLING_FEATURES,
        normaliser,
      ),
    }))
    .sort((left, right) => left.distance - right.distance)

  const scale = Math.max(ranked.length ? ranked[ranked.length - 1].distance : 0, 1)

  return {
    cohort: rows.length,
    rows: ranked.slice(0, limit).map(({ row, distance }) => ({
      id: row.id,
      name: row.name,
      score: Math.round(
        Math.max(0, Math.min(100, (1 - distance / scale) * 100)),
      ),
      balls: row.balls,
      traits: sharedTraits(
        targetVector,
        vectors.get(row.id)!,
        BOWLING_FEATURES,
        normaliser,
      ),
      stats: toBowlingStats({
        matches: row.matches,
        balls: row.balls,
        runs: row.runs,
        wickets: row.wickets,
        dots: row.dots,
      }),
    })),
  }
}