import {
  getBattingTotals,
  getBowlingTotals,
  type BattingTotals,
  type BowlingTotals,
} from './leaderboards.js'
import type { StatsFilter } from './metrics.js'

export type RadarDiscipline = 'batting' | 'bowling'
export type RadarFormat = 'int' | 'dec'

export type RadarValue = { value: number; percentile: number } | null

export type RadarAxis = {
  key: string
  label: string
  format: RadarFormat
  a: RadarValue
  b: RadarValue
}

export type RadarPlayerInfo = {
  id: number
  name: string
  qualified: boolean
  balls: number
}

export type RadarResult = {
  discipline: RadarDiscipline
  poolSize: number
  minimum: { balls: number; outs?: number; wickets?: number }
  a: RadarPlayerInfo
  b: RadarPlayerInfo
  axes: RadarAxis[]
}

export type RadarPlayerRef = { id: number; name: string }

/** Same qualification as the scatter chart: a real sample, not one big innings. */
const MIN_BALLS = 60

type AxisConfig = {
  key: string
  label: string
  format: RadarFormat
  /** false for economy, bowling average, bowling strike rate and dot balls. */
  higherIsBetter: boolean
}

const BATTING_AXES: AxisConfig[] = [
  { key: 'runs', label: 'Runs', format: 'int', higherIsBetter: true },
  { key: 'sr', label: 'Strike rate', format: 'dec', higherIsBetter: true },
  { key: 'avg', label: 'Average', format: 'dec', higherIsBetter: true },
  { key: 'sixesPer100', label: 'Sixes / 100 balls', format: 'dec', higherIsBetter: true },
  { key: 'boundaryPct', label: 'Boundary %', format: 'dec', higherIsBetter: true },
  { key: 'dotPct', label: 'Dot ball %', format: 'dec', higherIsBetter: false },
]

const BOWLING_AXES: AxisConfig[] = [
  { key: 'wickets', label: 'Wickets', format: 'int', higherIsBetter: true },
  { key: 'economy', label: 'Economy', format: 'dec', higherIsBetter: false },
  { key: 'average', label: 'Average', format: 'dec', higherIsBetter: false },
  { key: 'strikeRate', label: 'Strike rate', format: 'dec', higherIsBetter: false },
  { key: 'dotPct', label: 'Dot ball %', format: 'dec', higherIsBetter: true },
]

type Line = {
  id: number
  name: string
  balls: number
  qualified: boolean
  values: Record<string, number | null>
}

function battingLines(rows: BattingTotals[]): Line[] {
  return rows.map(({ id, name, balls, runs, outs, fours, sixes, dots }) => ({
    id,
    name,
    balls,
    qualified: balls >= MIN_BALLS && outs >= 1,
    values: {
      runs,
      sr: balls ? (runs / balls) * 100 : null,
      avg: outs ? runs / outs : null,
      sixesPer100: balls ? (sixes / balls) * 100 : null,
      boundaryPct: balls ? ((fours + sixes) / balls) * 100 : null,
      dotPct: balls ? (dots / balls) * 100 : null,
    },
  }))
}

function bowlingLines(rows: BowlingTotals[]): Line[] {
  return rows.map(({ id, name, balls, runs, wickets, dots }) => ({
    id,
    name,
    balls,
    qualified: balls >= MIN_BALLS && wickets >= 1,
    values: {
      wickets,
      economy: balls ? runs / (balls / 6) : null,
      average: wickets ? runs / wickets : null,
      strikeRate: wickets ? balls / wickets : null,
      dotPct: balls ? (dots / balls) * 100 : null,
    },
  }))
}

/**
 * Share of the qualified pool this value beats, 0-100. Ties beat nobody,
 * so two players level at the top both get the same percentile.
 */
function percentileOf(value: number, pool: number[], higherIsBetter: boolean) {
  if (pool.length <= 1) return 100

  let beaten = 0
  for (const other of pool) {
    if (higherIsBetter ? other < value : other > value) beaten += 1
  }

  return Math.round((beaten / (pool.length - 1)) * 100)
}

function roundValue(value: number, format: RadarFormat) {
  return format === 'int' ? Math.round(value) : Math.round(value * 100) / 100
}

function valueFor(
  line: Line | undefined,
  key: string,
  poolValues: number[],
  higherIsBetter: boolean,
  format: RadarFormat,
): RadarValue {
  if (!line || !line.qualified) return null

  const raw = line.values[key]
  if (typeof raw !== 'number') return null

  return {
    value: roundValue(raw, format),
    percentile: percentileOf(raw, poolValues, higherIsBetter),
  }
}

export async function getRadarComparison(
  a: RadarPlayerRef,
  b: RadarPlayerRef,
  discipline: RadarDiscipline,
  filter: StatsFilter = {},
): Promise<RadarResult> {
  const lines =
    discipline === 'batting'
      ? battingLines(await getBattingTotals(filter))
      : bowlingLines(await getBowlingTotals(filter))

  const configs = discipline === 'batting' ? BATTING_AXES : BOWLING_AXES
  const pool = lines.filter((line) => line.qualified)
  const lineA = lines.find((line) => line.id === a.id)
  const lineB = lines.find((line) => line.id === b.id)

  const axes: RadarAxis[] = configs.map((config) => {
    const poolValues = pool
      .map((line) => line.values[config.key])
      .filter((value): value is number => typeof value === 'number')

    return {
      key: config.key,
      label: config.label,
      format: config.format,
      a: valueFor(lineA, config.key, poolValues, config.higherIsBetter, config.format),
      b: valueFor(lineB, config.key, poolValues, config.higherIsBetter, config.format),
    }
  })

  return {
    discipline,
    poolSize: pool.length,
    minimum:
      discipline === 'batting'
        ? { balls: MIN_BALLS, outs: 1 }
        : { balls: MIN_BALLS, wickets: 1 },
    a: {
      id: a.id,
      name: a.name,
      qualified: Boolean(lineA?.qualified),
      balls: lineA?.balls ?? 0,
    },
    b: {
      id: b.id,
      name: b.name,
      qualified: Boolean(lineB?.qualified),
      balls: lineB?.balls ?? 0,
    },
    axes,
  }
}