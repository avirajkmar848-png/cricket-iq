import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { compareBatting, compareBowling,compareRadar } from '../api/compare'
import { getSeasons } from '../api/reference'
import CompareTable, { type CompareRowConfig } from '../components/CompareTable'
import PlayerPicker from '../components/PlayerPicker'
import { fmt, fmtInt } from '../lib/format'
import { usePlayerName } from '../lib/usePlayerName'
import type {
  BattingStats,
  BowlingStats,
  CompareResponse,
  RadarResponse,
  SeasonSummary,
} from '../api/types'
import RadarChart from '../components/RadarChart'

type Discipline = 'batting' | 'bowling'

const PILL_BASE = 'rounded-lg border px-3 py-1.5 text-sm transition-colors'
const PILL_ACTIVE = 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
const PILL_IDLE =
  'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'

const BATTING_ROWS: CompareRowConfig<BattingStats>[] = [
  { key: 'matches', label: 'Matches', format: (s) => fmtInt(s.matches) },
  { key: 'balls', label: 'Balls faced', format: (s) => fmtInt(s.balls) },
  { key: 'runs', label: 'Runs', format: (s) => fmtInt(s.runs), scored: true },
  { key: 'outs', label: 'Outs', format: (s) => fmtInt(s.outs) },
  { key: 'sr', label: 'Strike rate', format: (s) => fmt(s.sr), scored: true },
  { key: 'avg', label: 'Average', format: (s) => fmt(s.avg), scored: true },
  {key:'centuries', label: 'Centuries', format: (s) => fmtInt(s.centuries), scored: true},
  {key:'fifties', label: 'Fifties', format: (s) => fmtInt(s.fifties), scored: true},
  { key: 'fours', label: 'Fours', format: (s) => fmtInt(s.fours), scored: true },
  { key: 'sixes', label: 'Sixes', format: (s) => fmtInt(s.sixes), scored: true },
  { key: 'dotPct', label: 'Dot %', format: (s) => fmt(s.dotPct), scored: true },
]

const BOWLING_ROWS: CompareRowConfig<BowlingStats>[] = [
  { key: 'matches', label: 'Matches', format: (s) => fmtInt(s.matches) },
  { key: 'balls', label: 'Balls bowled', format: (s) => fmtInt(s.balls) },
  { key: 'runs', label: 'Runs conceded', format: (s) => fmtInt(s.runs) },
  { key: 'wickets', label: 'Wickets', format: (s) => fmtInt(s.wickets), scored: true },
  { key: 'economy', label: 'Economy', format: (s) => fmt(s.economy), scored: true },
  {key:'fourWicketHauls', label: '4-wicket hauls', format: (s) => fmtInt(s.fourWicketHauls), scored: true},
  {key:'fiveWicketHauls', label: '5-wicket hauls', format: (s) => fmtInt(s.fiveWicketHauls), scored: true},
    {
    key: 'average',
    label: 'Average',
    format: (s) => fmt(s.average),
    scored: true,
    unavailable: (s) => s.wickets === 0,
  },
  {
    key: 'strikeRate',
    label: 'Strike rate',
    format: (s) => fmt(s.strikeRate),
    scored: true,
    unavailable: (s) => s.wickets === 0,
  },
  { key: 'dotPct', label: 'Dot %', format: (s) => fmt(s.dotPct), scored: true },

]


function parseId(value: string | null): number | null {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

export default function ComparePage() {
  const [params, setParams] = useSearchParams()

  const aId = parseId(params.get('a'))
  const bId = parseId(params.get('b'))
  const discipline: Discipline =
    params.get('discipline') === 'bowling' ? 'bowling' : 'batting'
  const seasonParam = params.get('season')
  const season = seasonParam ? Number(seasonParam) : null

  const aName = usePlayerName(aId)
  const bName = usePlayerName(bId)

  const [seasons, setSeasons] = useState<SeasonSummary[]>([])
  const [battingResult, setBattingResult] =
    useState<CompareResponse<BattingStats> | null>(null)
  const [bowlingResult, setBowlingResult] =
    useState<CompareResponse<BowlingStats> | null>(null)
      const [radar, setRadar] = useState<RadarResponse | null>(null)
  const [radarLoading, setRadarLoading] = useState(false)
  const [radarError, setRadarError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getSeasons()
      .then((response) => setSeasons(response.data))
      .catch(() => setSeasons([]))
  }, [])

  useEffect(() => {
    if (!aId || !bId || aId === bId) {
           setBattingResult(null)
      setBowlingResult(null)
      setRadar(null)
      setRadarError(null)
      setRadarLoading(false)
      setError(null)
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

        setRadar(null)
    setRadarError(null)
    setRadarLoading(true)

    compareRadar(aId, bId, discipline, { season })
      .then((response) => {
        if (active) setRadar(response)
      })
      .catch((cause: unknown) => {
        if (active) {
          setRadarError(
            cause instanceof Error ? cause.message : 'Failed to build radar',
          )
        }
      })
      .finally(() => {
        if (active) setRadarLoading(false)
      })

    const load =
      discipline === 'batting'
        ? compareBatting(aId, bId, { season }).then((response) => {
            if (active) {
              setBattingResult(response)
              setBowlingResult(null)
            }
          })
        : compareBowling(aId, bId, { season }).then((response) => {
            if (active) {
              setBowlingResult(response)
              setBattingResult(null)
            }
          })

    load
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to compare')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [aId, bId, discipline, season])

  function update(next: Record<string, string | null>) {
    const copy = new URLSearchParams(params)

    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === '') copy.delete(key)
      else copy.set(key, value)
    }

    // replace: filter tweaks shouldn't fill up the Back button.
    setParams(copy, { replace: true })
  }

  const result = discipline === 'batting' ? battingResult : bowlingResult
  const samePlayer = aId !== null && aId === bId

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">Compare</h1>
        <p className="mt-1 text-sm text-slate-400">
          Two players, same filters, same window.
        </p>
      </div>

      <div className="grid gap-4 rounded-lg border border-slate-800 bg-slate-900/40 p-4 sm:grid-cols-2">
        <PlayerPicker
          label="Player A"
          selectedId={aId}
          selectedName={aName}
          onSelect={(player) => update({ a: String(player.id) })}
          onClear={() => update({ a: null })}
        />
        <PlayerPicker
          label="Player B"
          selectedId={bId}
          selectedName={bName}
          onSelect={(player) => update({ b: String(player.id) })}
          onClear={() => update({ b: null })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          {(['batting', 'bowling'] as Discipline[]).map((item) => (
            <button
              key={item}
              onClick={() => update({ discipline: item })}
              className={`${PILL_BASE} ${
                discipline === item ? PILL_ACTIVE : PILL_IDLE
              }`}
            >
              {item === 'batting' ? 'Batting' : 'Bowling'}
            </button>
          ))}
        </div>

        <label className="ml-auto flex items-center gap-2 text-sm text-slate-400">
          Season
          <select
            value={season ?? ''}
            onChange={(event) => update({ season: event.target.value || null })}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-slate-100"
          >
            <option value="">All seasons</option>
            {seasons.map((item) => (
              <option key={item.season} value={item.season}>
                {item.season}
              </option>
            ))}
          </select>
        </label>
      </div>

      {samePlayer && (
        <p className="text-sm text-amber-400">Pick two different players.</p>
      )}

      {!samePlayer && (!aId || !bId) && (
        <p className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          Pick two players above to compare them.
        </p>
      )}

      {loading && <p className="text-sm text-slate-400">Comparing…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!loading && !error && result && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <Link
              to={`/players/${result.a.id}`}
              className="text-lg font-semibold hover:text-emerald-400 hover:underline"
            >
              {result.a.name}
            </Link>
            <span className="text-slate-500">vs</span>
            <Link
              to={`/players/${result.b.id}`}
              className="text-lg font-semibold hover:text-emerald-400 hover:underline"
            >
              {result.b.name}
            </Link>
            <span className="ml-auto text-xs text-slate-500">
              {season ? `${season} season` : 'All seasons'} ·{' '}
              {discipline === 'batting' ? 'batting' : 'bowling'}
            </span>
          </div>

                    {(!result.a.stats || !result.b.stats) && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
              No {discipline} data for{' '}
              {[
                !result.a.stats ? result.a.name : null,
                !result.b.stats ? result.b.name : null,
              ]
                .filter(Boolean)
                .join(' and ')}{' '}
              {season ? `in the ${season} season` : 'across all seasons'}. Their
              side is shown as —.
            </p>
          )}



                    {radarLoading && (
            <p className="text-xs text-slate-500">Building percentile profile…</p>
          )}
          {radarError && <p className="text-xs text-rose-400">{radarError}</p>}
          {radar && !radarLoading && <RadarChart data={radar} />}

          {!loading && !error && discipline === 'batting' && battingResult && (
  <CompareTable
    a={battingResult.a}
    b={battingResult.b}
    rows={BATTING_ROWS}
    leaders={battingResult.leaders}
  />
)}

{!loading && !error && discipline === 'bowling' && bowlingResult && (
  <CompareTable
    a={bowlingResult.a}
    b={bowlingResult.b}
    rows={BOWLING_ROWS}
    leaders={bowlingResult.leaders}
  />
)}

          <p className="text-xs text-slate-500">
            Green = better on that metric. Runs conceded includes byes and
            leg-byes, which is why it can exceed the batter-side total.
          </p>
        </section>
      )}
    </div>
  )
}