import { useEffect, useRef, useState } from 'react'
import { fmt, fmtInt } from '../lib/format'
import type { PlayerSeasonStats } from '../api/types'

type Discipline = 'batting' | 'bowling'
type MetricKey = 'runs' | 'sr' | 'wickets' | 'economy'

type Metric = {
  key: MetricKey
  label: string
  format: (value: number) => string
}

const METRICS: Record<Discipline, Metric[]> = {
  batting: [
    { key: 'runs', label: 'Runs', format: fmtInt },
    { key: 'sr', label: 'Strike rate', format: (value) => fmt(value) },
  ],
  bowling: [
    { key: 'wickets', label: 'Wickets', format: fmtInt },
    { key: 'economy', label: 'Economy', format: (value) => fmt(value) },
  ],
}

function seasonValue(
  row: PlayerSeasonStats,
  discipline: Discipline,
  metric: MetricKey,
): number | null {
  if (discipline === 'batting') {
    if (!row.batting) return null
    return metric === 'runs' ? row.batting.runs : row.batting.sr
  }
  if (!row.bowling) return null
  return metric === 'wickets' ? row.bowling.wickets : row.bowling.economy
}

const CHART_H = 190
const PAD = { top: 14, right: 16, bottom: 24, left: 38 }

function niceMax(value: number): number {
  if (value <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(value)))
  const factor = value / exp
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
  return (steps.find((step) => factor <= step) ?? 10) * exp
}

function tickLabel(value: number): string {
  return Number.isInteger(value) ? fmtInt(value) : fmt(value, 1)
}

const PILL_BASE =
  'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors'
const PILL_ACTIVE = 'bg-accent/15 text-accent'
const PILL_IDLE = 'text-dim hover:text-chalk'

type Props = {
  rows: PlayerSeasonStats[]
  seasons: number[]
  activeSeason: number | null
  onSeasonChange: (season: number | null) => void
  canBat: boolean
  canBowl: boolean
}

export default function SeasonTrend({
  rows,
  seasons,
  activeSeason,
  onSeasonChange,
  canBat,
  canBowl,
}: Props) {
  const [discipline, setDiscipline] = useState<Discipline>(
    canBat ? 'batting' : 'bowling',
  )
  const [metric, setMetric] = useState<MetricKey>(canBat ? 'runs' : 'wickets')

  // Measure the SVG's real pixel width so labels stay ~10px on phones
  // instead of shrinking when the viewBox scales down.
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(760)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const update = () => setChartWidth(Math.max(280, Math.round(el.clientWidth)))
    update()

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const metrics = METRICS[discipline]
  const activeMetric = metrics.find((item) => item.key === metric) ?? metrics[0]
  const played = new Set(rows.map((row) => row.season))

  const points = rows
    .map((row) => {
      const value = seasonValue(row, discipline, metric)
      const index = seasons.indexOf(row.season)
      if (value === null || index === -1) return null
      return { season: row.season, value, index }
    })
    .filter(
      (point): point is { season: number; value: number; index: number } =>
        point !== null,
    )

  const innerW = chartWidth - PAD.left - PAD.right
  const innerH = CHART_H - PAD.top - PAD.bottom
  const baseline = PAD.top + innerH
  const yMax = niceMax(Math.max(...points.map((point) => point.value), 0))

  const xOf = (index: number) =>
    seasons.length <= 1
      ? PAD.left + innerW / 2
      : PAD.left + (index / (seasons.length - 1)) * innerW
  const yOf = (value: number) => PAD.top + innerH - (value / yMax) * innerH

  const coords = points.map((point) => ({
    ...point,
    x: xOf(point.index),
    y: yOf(point.value),
  }))

  const linePath = coords
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    )
    .join(' ')

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baseline} L ${coords[0].x.toFixed(1)} ${baseline} Z`
      : ''

  const ticks = [0, yMax / 2, yMax]
  const activeX =
    activeSeason !== null && seasons.includes(activeSeason)
      ? xOf(seasons.indexOf(activeSeason))
      : null

  function switchDiscipline(next: Discipline) {
    setDiscipline(next)
    setMetric(next === 'batting' ? 'runs' : 'wickets')
  }

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          Career by season · {activeMetric.label}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {canBat && canBowl && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => switchDiscipline('batting')}
                className={`${PILL_BASE} ${discipline === 'batting' ? PILL_ACTIVE : PILL_IDLE}`}
              >
                Batting
              </button>
              <button
                type="button"
                onClick={() => switchDiscipline('bowling')}
                className={`${PILL_BASE} ${discipline === 'bowling' ? PILL_ACTIVE : PILL_IDLE}`}
              >
                Bowling
              </button>
            </div>
          )}

          <select
            value={metric}
            onChange={(event) => setMetric(event.target.value as MetricKey)}
            aria-label="Season trend measure"
            className="rounded-md border border-line bg-ink-950 px-2 py-1 text-[12px] text-chalk"
          >
            {metrics.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {coords.length === 0 ? (
        <p className="px-4 py-8 text-sm text-mute">
          No {discipline} seasons to plot for this player.
        </p>
      ) : (
        <div className="px-2 pt-3 sm:px-4">
          <div ref={wrapRef}>
            <svg
              width={chartWidth}
              height={CHART_H}
              viewBox={`0 0 ${chartWidth} ${CHART_H}`}
              className="block"
              role="img"
              aria-label={`${activeMetric.label} by season`}
            >
              <defs>
                <linearGradient id="ciq-trend-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#e8b33c" stopOpacity="0.22" />
                  <stop offset="1" stopColor="#e8b33c" stopOpacity="0" />
                </linearGradient>
              </defs>

              {ticks.map((tick) => {
                const y = yOf(tick)
                return (
                  <g key={tick}>
                    <line
                      x1={PAD.left}
                      x2={chartWidth - PAD.right}
                      y1={y}
                      y2={y}
                      stroke="#23262c"
                      strokeWidth="1"
                    />
                    <text
                      x={PAD.left - 7}
                      y={y}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize="10"
                      fill="#6b7280"
                    >
                      {tickLabel(tick)}
                    </text>
                  </g>
                )
              })}

              {activeX !== null && (
                <line
                  x1={activeX}
                  x2={activeX}
                  y1={PAD.top}
                  y2={baseline}
                  stroke="#e8b33c"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
              )}

              {areaPath && <path d={areaPath} fill="url(#ciq-trend-area)" />}

              {coords.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#e8b33c"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {coords.map((point) => {
                const isActive = point.season === activeSeason
                return (
                  <g key={point.season}>
                    {isActive && (
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="6.5"
                        fill="none"
                        stroke="#e8b33c"
                        strokeOpacity="0.45"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle cx={point.x} cy={point.y} r="3.2" fill="#e8b33c" />
                    <circle cx={point.x} cy={point.y} r="10" fill="transparent">
                      <title>
                        {`${point.season} · ${activeMetric.label}: ${activeMetric.format(point.value)}`}
                      </title>
                    </circle>
                  </g>
                )
              })}

              {seasons.map((item, index) => {
                if (index % 3 !== 0 && index !== seasons.length - 1) return null
                return (
                  <text
                    key={item}
                    x={xOf(index)}
                    y={CHART_H - 5}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6b7280"
                  >
                    {item}
                  </text>
                )
              })}
            </svg>
          </div>
        </div>
      )}

      <div className="border-t border-line px-4 py-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
            Seasons
          </span>
          <span className="text-[10px] tabular-nums text-mute">
            {played.size} of {seasons.length} played
          </span>
        </div>

        <div
          className="mt-2 grid gap-0.5 sm:gap-1"
          style={{
            gridTemplateColumns: `repeat(${seasons.length}, minmax(0, 1fr))`,
          }}
        >
          {seasons.map((item) => {
            const hasPlayed = played.has(item)
            const isActive = item === activeSeason

            if (!hasPlayed) {
              return (
                <span
                  key={item}
                  title={`${item} · not played`}
                  className="h-5 rounded-[3px] bg-ink-850"
                />
              )
            }

            return (
              <button
                key={item}
                type="button"
                onClick={() => onSeasonChange(isActive ? null : item)}
                title={
                  isActive
                    ? `${item} · click to show career`
                    : `${item} · click to filter by this season`
                }
                aria-label={`Show ${item} season`}
                aria-pressed={isActive}
                className={`h-5 rounded-[3px] transition-colors ${
                  isActive
                    ? 'bg-accent ring-2 ring-accent/50 ring-offset-2 ring-offset-ink-900'
                    : 'bg-accent/70 hover:bg-accent'
                }`}
              />
            )
          })}
        </div>

        {seasons.length > 0 && (
          <div className="mt-1.5 flex justify-between text-[10px] tabular-nums text-mute">
            <span>{seasons[0]}</span>
            <span>{seasons[seasons.length - 1]}</span>
          </div>
        )}
      </div>
    </section>
  )
}