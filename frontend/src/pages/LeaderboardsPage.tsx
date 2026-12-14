import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  getBattingLeaderboard,
  getBowlingLeaderboard,
} from '../api/leaderboards'
import LeaderboardTable, { type Column } from '../components/LeaderboardTable'
import { fmt, fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import type {
  BattingMetric,
  BattingStats,
  BowlingMetric,
  BowlingStats,
  LeaderboardEntry,
  Phase,
} from '../api/types'

type Discipline = 'batting' | 'bowling'

const DISCIPLINES: { key: Discipline; label: string }[] = [
  { key: 'batting', label: 'Batting' },
  { key: 'bowling', label: 'Bowling' },
]

const BATTING_METRICS: { key: BattingMetric; label: string }[] = [
  { key: 'runs', label: 'Runs' },
  { key: 'sr', label: 'Strike rate' },
  { key: 'avg', label: 'Average' },
  { key: 'fours', label: 'Fours' },
  { key: 'sixes', label: 'Sixes' },
]

const BOWLING_METRICS: { key: BowlingMetric; label: string }[] = [
  { key: 'wickets', label: 'Wickets' },
  { key: 'economy', label: 'Economy' },
  { key: 'average', label: 'Average' },
  { key: 'dotPct', label: 'Dot %' },
]

const PHASE_OPTIONS: { key: Phase | null; label: string }[] = [
  { key: null, label: 'All phases' },
  { key: 'POWERPLAY', label: 'Powerplay' },
  { key: 'MIDDLE', label: 'Middle' },
  { key: 'DEATH', label: 'Death' },
  { key: 'SUPEROVER', label: 'Super over' },
]

const PHASE_KEYS: Phase[] = ['POWERPLAY', 'MIDDLE', 'DEATH', 'SUPEROVER']
const MIN_BALLS_OPTIONS = [100, 250, 500, 1000]

/**
 * Each metric has its own default qualification on the server.
 * Mirrored here only to *describe* the filter, never to re-filter rows.
 */
const DEFAULT_MIN_BALLS: Record<string, number> = {
  runs: 100,
  sr: 300,
  avg: 100,
  fours: 100,
  sixes: 100,
  wickets: 300,
  economy: 300,
  average: 300,
  dotPct: 300,
}

const BATTING_COLUMNS: Column<BattingStats>[] = [
  { key: 'matches', label: 'Mat', render: (s) => fmtInt(s.matches) },
  { key: 'runs', label: 'Runs', render: (s) => fmtInt(s.runs) },
  { key: 'sr', label: 'SR', render: (s) => fmt(s.sr) },
  { key: 'avg', label: 'Avg', render: (s) => fmt(s.avg) },
  { key: 'fours', label: '4s', render: (s) => fmtInt(s.fours) },
  { key: 'sixes', label: '6s', render: (s) => fmtInt(s.sixes) },
  { key: 'dotPct', label: 'Dot%', render: (s) => fmt(s.dotPct) },
]

const BOWLING_COLUMNS: Column<BowlingStats>[] = [
  { key: 'matches', label: 'Mat', render: (s) => fmtInt(s.matches) },
  { key: 'wickets', label: 'Wkts', render: (s) => fmtInt(s.wickets) },
  { key: 'economy', label: 'Econ', render: (s) => fmt(s.economy) },
  { key: 'average', label: 'Avg', render: (s) => fmt(s.average) },
  { key: 'balls', label: 'Balls', render: (s) => fmtInt(s.balls) },
  { key: 'dotPct', label: 'Dot%', render: (s) => fmt(s.dotPct) },
]

const PILL_BASE = 'rounded-lg border px-3 py-1.5 text-sm transition-colors'
const PILL_ACTIVE = 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
const PILL_IDLE =
  'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'

export default function LeaderboardsPage() {
  const [params, setParams] = useSearchParams()
  const seasons = useSeasons()

  const discipline: Discipline =
    params.get('discipline') === 'bowling' ? 'bowling' : 'batting'

  const metricOptions: { key: BattingMetric | BowlingMetric; label: string }[] =
    discipline === 'batting' ? BATTING_METRICS : BOWLING_METRICS

  // A hand-edited URL can pair discipline=bowling with metric=sr.
  // Derive a valid metric instead of redirecting or erroring.
  const requestedMetric = params.get('metric')
  const metric =
    metricOptions.find((item) => item.key === requestedMetric)?.key ??
    metricOptions[0].key

  const rawSeason = Number(params.get('season'))
  const season =
    Number.isInteger(rawSeason) && rawSeason >= 2008 && rawSeason <= 2026
      ? rawSeason
      : null

  const requestedPhase = params.get('phase')
  const phase: Phase | null = PHASE_KEYS.includes(requestedPhase as Phase)
    ? (requestedPhase as Phase)
    : null

  const rawMinBalls = Number(params.get('minBalls'))
  const minBalls = MIN_BALLS_OPTIONS.includes(rawMinBalls) ? rawMinBalls : null

  const [battingRows, setBattingRows] = useState<LeaderboardEntry<BattingStats>[]>([])
  const [bowlingRows, setBowlingRows] = useState<LeaderboardEntry<BowlingStats>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    const query = { season, phase, minBalls: minBalls ?? undefined }

    const load =
      discipline === 'batting'
        ? getBattingLeaderboard(metric as BattingMetric, query).then((response) => {
            if (active) setBattingRows(response.data)
          })
        : getBowlingLeaderboard(metric as BowlingMetric, query).then((response) => {
            if (active) setBowlingRows(response.data)
          })

    load
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load leaderboard')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [discipline, metric, season, phase, minBalls])

  function update(next: Record<string, string | null>) {
    const copy = new URLSearchParams(params)

    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === '') copy.delete(key)
      else copy.set(key, value)
    }

    setParams(copy, { replace: true })
  }

  const effectiveMinBalls = minBalls ?? DEFAULT_MIN_BALLS[metric] ?? 0
  const qualification =
    metric === 'avg'
      ? `${effectiveMinBalls} balls faced and 15 outs`
      : metric === 'average'
        ? `${effectiveMinBalls} balls bowled and 15 wickets`
        : `${effectiveMinBalls} balls`

  const hasFilters = ['discipline', 'metric', 'season', 'phase', 'minBalls'].some(
    (key) => params.has(key),
  )

  const activePhaseLabel =
    PHASE_OPTIONS.find((item) => item.key === phase)?.label ?? 'All phases'

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leaderboards</h1>
          <p className="mt-1 text-sm text-slate-400">
            {season ? `${season} season` : 'All seasons, 2008 – 2026'}
            {phase ? ` · ${activePhaseLabel}` : ''}
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Season
          <select
            value={season ?? ''}
            onChange={(event) => update({ season: event.target.value || null })}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-slate-100"
          >
            <option value="">All seasons</option>
            {seasons.map((item) => (
              <option key={item.season} value={item.season}>
                {item.season} ({item.matches} matches)
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {DISCIPLINES.map((item) => (
          <button
            key={item.key}
            onClick={() =>
              update({
                discipline: item.key,
                metric: item.key === 'batting' ? 'runs' : 'wickets',
              })
            }
            className={`${PILL_BASE} ${
              discipline === item.key ? PILL_ACTIVE : PILL_IDLE
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {metricOptions.map((item) => (
          <button
            key={item.key}
            onClick={() => update({ metric: item.key })}
            className={`${PILL_BASE} ${metric === item.key ? PILL_ACTIVE : PILL_IDLE}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs uppercase tracking-wider text-slate-500">
          Phase
        </span>
        {PHASE_OPTIONS.map((item) => (
          <button
            key={item.label}
            onClick={() => update({ phase: item.key })}
            className={`${PILL_BASE} ${phase === item.key ? PILL_ACTIVE : PILL_IDLE}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-400">
          Min balls
          <select
            value={minBalls ?? ''}
            onChange={(event) => update({ minBalls: event.target.value || null })}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
          >
            <option value="">Metric default</option>
            {MIN_BALLS_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        {hasFilters && (
          <button
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
            className="text-xs text-slate-400 hover:text-emerald-400"
          >
            Reset filters
          </button>
        )}
      </div>

      {loading && <p className="mt-6 text-sm text-slate-400">Loading…</p>}
      {error && <p className="mt-6 text-sm text-rose-400">{error}</p>}

      {!loading && !error && discipline === 'batting' && (
        <LeaderboardTable
          rows={battingRows}
          columns={BATTING_COLUMNS}
          highlight={metric}
        />
      )}

      {!loading && !error && discipline === 'bowling' && (
        <LeaderboardTable
          rows={bowlingRows}
          columns={BOWLING_COLUMNS}
          highlight={metric}
        />
      )}

      {!loading && !error && (
        <p className="mt-3 text-xs text-slate-500">
          Qualification: at least {qualification}. The Min balls control
          overrides the metric's default.
        </p>
      )}
    </div>
  )
}