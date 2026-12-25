import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { getPlayerProfile } from '../api/players'
import {
  getBattingSplits,
  getBowlingSplits,
  type BowlingSplitDimension,
  type SplitDimension,
} from '../api/splits'
import MatchupsSection from '../components/MatchupsSection'
import SplitChart from '../components/SplitChart'
import SplitTable, { type SplitColumn } from '../components/SplitTable'
import StatCard from '../components/StatCard'
import { fmt, fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import SeasonTrend from '../components/SeasonTrend'
import type {
  BattingSplitRow,
  BattingStats,
  BowlingSplitRow,
  BowlingStats,
  PlayerSeasonStats,
  PlayerSummary,
} from '../api/types'
import SimilarPlayers from '../components/SimilarPlayers'
import { teamBrand } from '../lib/teams'

type Profile = {
  player: PlayerSummary
  batting: BattingStats | null
  bowling: BowlingStats | null
  span: { firstSeason: number; lastSeason: number; seasons: number } | null
    seasons: PlayerSeasonStats[]
}

type Discipline = 'batting' | 'bowling'
type ChartMetric =
  | 'runs'
  | 'sr'
  | 'avg'
  | 'fours'
  | 'sixes'
  | 'wickets'
  | 'economy'
  | 'average'
  | 'dotPct'

type AnyDimension = SplitDimension | BowlingSplitDimension

const DIMENSIONS: Record<Discipline, { key: AnyDimension; label: string }[]> = {
  batting: [
    { key: 'phase', label: 'Phase' },
    { key: 'opponent', label: 'Opponent' },
    { key: 'venue', label: 'Venue' },
    { key: 'bowlingType', label: 'vs Bowling type' },
    { key: 'bowlerStyle', label: 'vs Bowling style' },
  ],
  bowling: [
    { key: 'phase', label: 'Phase' },
    { key: 'opponent', label: 'Opponent' },
    { key: 'venue', label: 'Venue' },
    { key: 'batterHand', label: 'vs Batter hand' },
  ],
}

/**
 * Almost every dimension exists for both disciplines. Exactly two do not:
 * a batter has no "vs batter hand" split, and your own bowling has a single
 * style, so "vs bowling style" would be a one-row chart.
 */
function isBattingOnly(value: AnyDimension): value is 'bowlerStyle' {
  return value === 'bowlerStyle'
}

function isBowlingOnly(value: AnyDimension): value is 'batterHand' {
  return value === 'batterHand'
}

const BATTING_METRICS: { key: ChartMetric; label: string }[] = [
  { key: 'runs', label: 'Runs' },
  { key: 'sr', label: 'Strike rate' },
  { key: 'avg', label: 'Average' },
  { key: 'fours', label: 'Fours' },
  { key: 'sixes', label: 'Sixes' },
]

const BOWLING_METRICS: { key: ChartMetric; label: string }[] = [
  { key: 'wickets', label: 'Wickets' },
  { key: 'economy', label: 'Economy' },
  { key: 'average', label: 'Average' },
  { key: 'dotPct', label: 'Dot %' },
]

const COUNT_METRICS: ChartMetric[] = ['runs', 'fours', 'sixes', 'wickets']

const BATTING_COLUMNS: SplitColumn<BattingSplitRow>[] = [
  { key: 'balls', label: 'Balls', render: (row) => fmtInt(row.balls) },
  { key: 'runs', label: 'Runs', render: (row) => fmtInt(row.runs) },
  { key: 'sr', label: 'SR', render: (row) => fmt(row.sr) },
  { key: 'avg', label: 'Avg', render: (row) => fmt(row.avg) },
  { key: 'dotPct', label: 'Dot%', render: (row) => fmt(row.dotPct) },
]

const BOWLING_COLUMNS: SplitColumn<BowlingSplitRow>[] = [
  { key: 'balls', label: 'Balls', render: (row) => fmtInt(row.balls) },
  { key: 'wickets', label: 'Wkts', render: (row) => fmtInt(row.wickets) },
  { key: 'economy', label: 'Econ', render: (row) => fmt(row.economy) },
  { key: 'average', label: 'Avg', render: (row) => (row.wickets > 0 ? fmt(row.average) : '—') },  { key: 'strikeRate', label: 'SR', render: (row) => (row.wickets > 0 ? fmt(row.strikeRate) : '—') },
  { key: 'dotPct', label: 'Dot%', render: (row) => fmt(row.dotPct) },
]
const TOP_ROWS = 15



function battingValue(row: BattingSplitRow, metric: ChartMetric): number {
  switch (metric) {
    case 'sr':
      return row.sr
    case 'avg':
      return row.avg
    case 'fours':
      return row.fours
    case 'sixes':
      return row.sixes
    default:
      return row.runs
  }
}

function bowlingValue(row: BowlingSplitRow, metric: ChartMetric): number {
  switch (metric) {
    case 'economy':
      return row.economy
    case 'average':
      return row.average
    case 'dotPct':
      return row.dotPct
    default:
      return row.wickets
  }
}

const PILL_BASE = 'rounded-lg border px-3 py-1.5 text-sm transition-colors'
const PILL_ACTIVE = 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
const PILL_IDLE =
  'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'

export default function PlayerPage() {
  const { id } = useParams()
  const playerId = Number(id)

  const [params, setParams] = useSearchParams()
  const seasons = useSeasons()

  // "?season=abc" or "?season=1999" must not reach the API as a 400.
  const rawSeason = Number(params.get('season'))
  const season =
    Number.isInteger(rawSeason) && rawSeason >= 2008 && rawSeason <= 2026
      ? rawSeason
      : null

  function changeSeason(next: number | null) {
    const copy = new URLSearchParams(params)
    if (next) copy.set('season', String(next))
    else copy.delete('season')

    // replace: flipping through seasons shouldn't fill the Back button.
    setParams(copy, { replace: true })
  }

  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [discipline, setDiscipline] = useState<Discipline>('batting')
  const [dimension, setDimension] = useState<AnyDimension>('phase')
  const [metric, setMetric] = useState<ChartMetric>('runs')

  const [battingSplits, setBattingSplits] = useState<BattingSplitRow[]>([])
  const [bowlingSplits, setBowlingSplits] = useState<BowlingSplitRow[]>([])
  const [splitLoading, setSplitLoading] = useState(false)
  const [splitError, setSplitError] = useState<string | null>(null)

  useEffect(() => {
    if (!Number.isInteger(playerId) || playerId <= 0) {
      setError('Invalid player id')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    getPlayerProfile(playerId, { season })
      .then((response) => {
        if (active) setProfile(response.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load player')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [playerId, season])

  useEffect(() => {
    if (!profile) return
    // Nothing to split if the player did nothing in this season.
    if (!profile.batting && !profile.bowling) return

    let active = true
    setSplitLoading(true)
    setSplitError(null)

    const isBatting = discipline === 'batting'

    // Never send a dimension the other endpoint would reject:
    // "vs Batter hand" means nothing about your own batting, and
    // "vs Bowling style" is a constant for your own bowling.
    const battingDimension: SplitDimension = isBowlingOnly(dimension)
      ? 'phase'
      : dimension
    const bowlingDimension: BowlingSplitDimension =
      isBattingOnly(dimension) || dimension === 'bowlingType'
      ? 'phase'
      : dimension

    const load = isBatting
      ? getBattingSplits(playerId, battingDimension, { season })
      : getBowlingSplits(playerId, bowlingDimension, { season })

    load
      .then((response) => {
        if (!active) return
        if (isBatting) setBattingSplits(response.data as BattingSplitRow[])
        else setBowlingSplits(response.data as BowlingSplitRow[])
      })
      .catch((cause: unknown) => {
        if (active) {
          setSplitError(cause instanceof Error ? cause.message : 'Failed to load splits')
        }
      })
      .finally(() => {
        if (active) setSplitLoading(false)
      })

    return () => {
      active = false
    }
  }, [profile, playerId, discipline, dimension, season])

  // A season where the player only bowled hides the toggle, so the active
  // discipline has to follow whatever actually exists.
  useEffect(() => {
    if (!profile) return

    if (!profile.batting && profile.bowling) {
      setDiscipline('bowling')
      setMetric('wickets')
    } else if (!profile.bowling && profile.batting) {
      setDiscipline('batting')
      setMetric('runs')
    }
  }, [profile])

  if (loading) return <p className="text-sm text-slate-400">Loading player…</p>
  if (error) return <p className="text-sm text-rose-400">{error}</p>
  if (!profile) return null

  const { player, batting, bowling,span} = profile
  const hasData = Boolean(batting || bowling)

    const careerLabel = span
    ? span.firstSeason === span.lastSeason
      ? `Career, ${span.firstSeason}`
      : `Career, ${span.firstSeason} – ${span.lastSeason} · ${span.seasons} seasons`
    : 'Career'

      const hasBatting = profile.seasons.some((row) => row.batting !== null)
  const hasBowling = profile.seasons.some((row) => row.bowling !== null)

  const meta = [
    player.role,
    player.country,
    player.battingHand !== 'UNKNOWN' ? `${player.battingHand} hand` : null,
    player.isWicketkeeper ? 'Wicketkeeper' : null,
  ].filter(Boolean)

  const dimensions = DIMENSIONS[discipline]
  const metrics = discipline === 'batting' ? BATTING_METRICS : BOWLING_METRICS
  const rows = discipline === 'batting' ? battingSplits : bowlingSplits

  const chartData = rows.slice(0, TOP_ROWS).map((row) => ({
    label: row.label,
    full: row.label,
    value:
      discipline === 'batting'
        ? battingValue(row as BattingSplitRow, metric)
        : bowlingValue(row as BowlingSplitRow, metric),
  }))

  const activeMetricLabel =
    metrics.find((item) => item.key === metric)?.label ?? 'Value'
  const formatValue = COUNT_METRICS.includes(metric) ? fmtInt : fmt

    // Team colours only mean something for the Opponent split.
  const opponentColor =
    dimension === 'opponent'
      ? (label: string) => teamBrand(label)?.color
      : undefined

    function switchDiscipline(next: Discipline) {
    setDiscipline(next)
    setMetric(next === 'batting' ? 'runs' : 'wickets')

    // Drop a dimension the new discipline doesn't offer, instead of
    // sending it to an endpoint that will reject it.
    if (!DIMENSIONS[next].some((item) => item.key === dimension)) {
      setDimension('phase')
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/leaderboards" className="text-sm text-slate-400 hover:text-slate-200">
            ← Leaderboards
          </Link>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-chalk">{player.name}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {season ? `${season} season` : careerLabel}
            {meta.length > 0 ? ` · ${meta.join(' · ')}` : ''}
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Season
          <select
            value={season ?? ''}
            onChange={(event) =>
              changeSeason(event.target.value ? Number(event.target.value) : null)
            }
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-slate-100"
          >
            <option value="">Career</option>
            {seasons.map((item) => (
              <option key={item.season} value={item.season}>
                {item.season}
              </option>
            ))}
          </select>
        </label>
      </div>

      {batting && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Batting
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <StatCard label="Matches" value={fmtInt(batting.matches)} />
            <StatCard label="Runs" value={fmtInt(batting.runs)} />
            <StatCard label="SR" value={fmt(batting.sr)} />
            <StatCard label="Average" value={fmt(batting.avg)} />
            <StatCard label="Fours" value={fmtInt(batting.fours)} />
            <StatCard label="Sixes" value={fmtInt(batting.sixes)} />
            <StatCard label="Dot %" value={fmt(batting.dotPct)} />
          </div>
        </section>
      )}

      {bowling && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Bowling
          </h2>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <StatCard label="Matches" value={fmtInt(bowling.matches)} />
            <StatCard label="Wickets" value={fmtInt(bowling.wickets)} />
            <StatCard label="Economy" value={fmt(bowling.economy)} />
            <StatCard label="Average" value={bowling.wickets > 0 ? fmt(bowling.average) : '—'} />            <StatCard
              label="Strike rate"
              value={bowling.wickets > 0 ? fmt(bowling.strikeRate) : '—'}
            />
            <StatCard label="Balls" value={fmtInt(bowling.balls)} />
            <StatCard label="Dot %" value={fmt(bowling.dotPct)} />
          </div>
        </section>
      )}

      {!hasData && (
        <p className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          {`${player.name} has no IPL data${season ? ` in ${season}.` : ' in this dataset.'}`}
          {season ? ' Try another season, or switch back to Career.' : ''}
        </p>
      )}

            {seasons.length > 0 && profile.seasons.length > 0 && (
        <SeasonTrend
          key={player.id}
          rows={profile.seasons}
          seasons={seasons.map((item) => item.season)}
          activeSeason={season}
          onSeasonChange={changeSeason}
          canBat={hasBatting}
          canBowl={hasBowling}
        />
      )}

      {hasData && (
        <>
          <section>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Breakdown
              </h2>

              {batting && bowling && (
                <div className="flex gap-2">
                  <button
                    onClick={() => switchDiscipline('batting')}
                    className={`${PILL_BASE} ${discipline === 'batting' ? PILL_ACTIVE : PILL_IDLE}`}
                  >
                    Batting
                  </button>
                  <button
                    onClick={() => switchDiscipline('bowling')}
                    className={`${PILL_BASE} ${discipline === 'bowling' ? PILL_ACTIVE : PILL_IDLE}`}
                  >
                    Bowling
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {dimensions.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setDimension(item.key)}
                  className={`${PILL_BASE} ${dimension === item.key ? PILL_ACTIVE : PILL_IDLE}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-slate-500">Measure</span>
              <select
                value={metric}
                onChange={(event) => setMetric(event.target.value as ChartMetric)}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
              >
                {metrics.map((item) => (
                  <option key={item.key} value={item.key}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {splitLoading && <p className="mt-4 text-sm text-slate-400">Loading splits…</p>}
            {splitError && <p className="mt-4 text-sm text-rose-400">{splitError}</p>}

            {!splitLoading && !splitError && discipline === 'batting' && (
              <>
                <SplitChart data={chartData} valueLabel={activeMetricLabel} format={formatValue} colorOf={opponentColor} />
                <SplitTable rows={battingSplits.slice(0, TOP_ROWS)} columns={BATTING_COLUMNS} />
              </>
            )}

            {!splitLoading && !splitError && discipline === 'bowling' && (
              <>
                <SplitChart data={chartData} valueLabel={activeMetricLabel} format={formatValue} colorOf={opponentColor} />
                <SplitTable rows={bowlingSplits.slice(0, TOP_ROWS)} columns={BOWLING_COLUMNS} />
              </>
            )}
          </section>

          <MatchupsSection
            playerId={playerId}
            canBat={batting !== null}
            canBowl={bowling !== null}
            season={season}
          />
                    <SimilarPlayers
            playerId={playerId}
            canBat={batting !== null}
            canBowl={bowling !== null}
            season={season}
          />
        </>
      )}
    </div>
  )
}