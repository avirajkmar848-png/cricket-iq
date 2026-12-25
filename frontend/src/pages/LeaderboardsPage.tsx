import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  getBattingLeaderboard,
  getBattingScatter,
  getBowlingLeaderboard,
  getBowlingScatter,
} from '../api/leaderboards'
import LeaderboardTable, { type Column } from '../components/LeaderboardTable'
import ScatterChart from '../components/ScatterChart'
import { fmt, fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import type {
  BattingMetric,
  BattingStats,
  BowlingMetric,
  BowlingStats,
  LeaderboardEntry,
  Phase,
  ScatterEntry,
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
  { key: 'strikeRate', label: 'Strike rate' },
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
const LIMIT_OPTIONS = [10, 25, 50, 100]
const DEFAULT_LIMIT = 10

// Bounds mirror the API validator. Blank in the UI/URL = no minimum.
const MAX_MIN_BALLS = 10000
const MAX_MIN_DISMISSALS = 1000

function parseMinimum(raw: string | null, max: number): number | null {
  if (raw === null) return null
  const value = Number(raw)
  return Number.isInteger(value) && value > 0 && value <= max ? value : null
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
 { key: 'average', label: 'Avg', render: (s) => (s.wickets>0 ? fmt(s.average):'\u2014') },
  { key: 'strikeRate', label: 'SR', render: (s) => (s.wickets > 0 ? fmt(s.strikeRate) : '—') },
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

      // 100+ ball thresholds can never be met in a Super over, so that phase
  // gets its own option list and its own default. An old ?minBalls=100 in
  // a hand-edited URL falls back to the default instead of emptying the table.
    // Blank or out-of-range values in the URL mean "no minimum".
  const minBalls = parseMinimum(params.get('minBalls'), MAX_MIN_BALLS)
  const minOuts = parseMinimum(params.get('minOuts'), MAX_MIN_DISMISSALS)
  const minWickets = parseMinimum(params.get('minWickets'), MAX_MIN_DISMISSALS)

  // "?limit=abc" or "?limit=500" falls back to 10 instead of reaching the API.
  const rawLimit = Number(params.get('limit'))
  const limit = LIMIT_OPTIONS.includes(rawLimit) ? rawLimit : DEFAULT_LIMIT

  const [battingRows, setBattingRows] = useState<LeaderboardEntry<BattingStats>[]>([])
  const [bowlingRows, setBowlingRows] = useState<LeaderboardEntry<BowlingStats>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

            const query = {
      season,
      phase,
      limit,
      minBalls: minBalls ?? undefined,
      minOuts: metric === 'avg' && minOuts ? minOuts : undefined,
      minWickets:
        (metric === 'average' || metric === 'strikeRate') && minWickets
          ? minWickets
          : undefined,
    }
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
  }, [discipline, metric, season, phase, minBalls, minOuts, minWickets, limit])

    // The scatter shows every qualified player, not the ranked top N, so it
  // needs a real sample: at least 60 balls and 1 out / 1 wicket.
  const chartMinBalls = Math.max(60, minBalls ?? 0)
  const chartMinOuts = Math.max(1, minOuts ?? 0)
  const chartMinWickets = Math.max(1, minWickets ?? 0)

  const [battingScatter, setBattingScatter] = useState<ScatterEntry<BattingStats>[]>([])
  const [bowlingScatter, setBowlingScatter] = useState<ScatterEntry<BowlingStats>[]>([])
  const [scatterLoading, setScatterLoading] = useState(true)
  const [scatterError, setScatterError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setScatterLoading(true)
    setScatterError(null)

    const common = { season, phase, minBalls: chartMinBalls }
    const load =
      discipline === 'batting'
        ? getBattingScatter({ ...common, minOuts: chartMinOuts }).then((response) => {
            if (active) setBattingScatter(response.data)
          })
        : getBowlingScatter({ ...common, minWickets: chartMinWickets }).then((response) => {
            if (active) setBowlingScatter(response.data)
          })

    load
      .catch((cause: unknown) => {
        if (active) {
          setScatterError(
            cause instanceof Error ? cause.message : 'Failed to load scatter chart',
          )
        }
      })
      .finally(() => {
        if (active) setScatterLoading(false)
      })

    return () => {
      active = false
    }
  }, [discipline, season, phase, chartMinBalls, chartMinOuts, chartMinWickets])

  function update(next: Record<string, string | null>) {
    const copy = new URLSearchParams(params)

    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === '') copy.delete(key)
      else copy.set(key, value)
    }

    setParams(copy, { replace: true })
  }

  // In a Super over the server defaults fall to 1 ball; everywhere else they
    // are empty by default; the user sets any minimum they want.
    const isBatting = discipline === 'batting'
  const qualificationParts: string[] = []

  if (minBalls) {
    qualificationParts.push(
      `${fmtInt(minBalls)} balls ${isBatting ? 'faced' : 'bowled'}`,
    )
  }
  if (isBatting && metric === 'avg' && minOuts) {
    qualificationParts.push(`${fmtInt(minOuts)} ${minOuts === 1 ? 'out' : 'outs'}`)
  }
  if (
    !isBatting &&
    (metric === 'average' || metric === 'strikeRate') &&
    minWickets
  ) {
    qualificationParts.push(
      `${fmtInt(minWickets)} ${minWickets === 1 ? 'wicket' : 'wickets'}`,
    )
  }

  const qualification =
    qualificationParts.length > 0 ? qualificationParts.join(' and ') : null
  
    
      const hasFilters = [
    'discipline',
    'metric',
    'season',
    'phase',
    'minBalls',
    'minOuts',
    'minWickets',
    'limit',
  ].some((key) => params.has(key))

  const activePhaseLabel =
    PHASE_OPTIONS.find((item) => item.key === phase)?.label ?? 'All phases'

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">Leaderboards</h1>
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
                minOuts: null,
                minWickets: null,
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
                       onClick={() => {
              const next: Record<string, string | null> = { metric: item.key }
              if (item.key !== 'avg') next.minOuts = null
              if (item.key !== 'average' && item.key !== 'strikeRate') {
                next.minWickets = null
              }
              update(next)
            }}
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
          <input
            type="number"
            min={1}
            max={MAX_MIN_BALLS}
            step={1}
            placeholder="Any"
            value={minBalls ?? ''}
            onChange={(event) =>
              update({
                minBalls:
                  parseMinimum(event.target.value, MAX_MIN_BALLS)?.toString() ?? null,
              })
            }
            className="w-24 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-600"
          />
        </label>

        {discipline === 'batting' && metric === 'avg' && (
          <label className="flex items-center gap-2 text-sm text-slate-400">
            Min outs
            <input
              type="number"
              min={1}
              max={MAX_MIN_DISMISSALS}
              step={1}
              placeholder="Any"
              value={minOuts ?? ''}
              onChange={(event) =>
                update({
                  minOuts:
                    parseMinimum(event.target.value, MAX_MIN_DISMISSALS)?.toString() ??
                    null,
                })
              }
              className="w-24 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-600"
            />
          </label>
        )}

        {discipline === 'bowling' &&
          (metric === 'average' || metric === 'strikeRate') && (
            <label className="flex items-center gap-2 text-sm text-slate-400">
              Min wickets
              <input
                type="number"
                min={1}
                max={MAX_MIN_DISMISSALS}
                step={1}
                placeholder="Any"
                value={minWickets ?? ''}
                onChange={(event) =>
                  update({
                    minWickets:
                      parseMinimum(event.target.value, MAX_MIN_DISMISSALS)?.toString() ??
                      null,
                  })
                }
                className="w-24 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-600"
              />
            </label>
          )}

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Show
          <select
            value={limit}
            onChange={(event) =>
              update({
                limit:
                  Number(event.target.value) === DEFAULT_LIMIT
                    ? null
                    : event.target.value,
              })
            }
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
          >
            {LIMIT_OPTIONS.map((value) => (
              <option key={value} value={value}>
                Top {value}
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

            <div className="mt-6">
        {scatterLoading && (
          <p className="rounded-lg border border-line bg-ink-900 px-4 py-6 text-sm text-mute">
            Loading scatter…
          </p>
        )}
        {scatterError && <p className="text-sm text-rose-400">{scatterError}</p>}
        {!scatterLoading && !scatterError && discipline === 'batting' && (
          <ScatterChart
            discipline="batting"
            rows={battingScatter}
            minBalls={chartMinBalls}
            minOuts={chartMinOuts}
          />
        )}
        {!scatterLoading && !scatterError && discipline === 'bowling' && (
          <ScatterChart
            discipline="bowling"
            rows={bowlingScatter}
            minBalls={chartMinBalls}
            minWickets={chartMinWickets}
          />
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
          {qualification
            ? `Qualification: at least ${qualification}.`
            : 'No minimum applied: every player is ranked. Set Min balls to filter out small samples.'}
        </p>
      
      )}
    </div>
  )
}