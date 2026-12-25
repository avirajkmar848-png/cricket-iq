import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fmt, fmtInt } from '../lib/format'
import type { BattingStats, BowlingStats, ScatterEntry } from '../api/types'

type Props =
  | {
      discipline: 'batting'
      rows: ScatterEntry<BattingStats>[]
      minBalls: number
      minOuts: number
    }
  | {
      discipline: 'bowling'
      rows: ScatterEntry<BowlingStats>[]
      minBalls: number
      minWickets: number
    }

type Point = {
  id: number
  name: string
  x: number
  y: number
  size: number
  detail: string
}

type Config = {
  title: string
  xLabel: string
  yLabel: string
  xFormat: (value: number) => string
  yFormat: (value: number) => string
  xZero: boolean
  yZero: boolean
  note: string
  empty: string
}

type Domain = { min: number; max: number; ticks: number[] }

const ACCENT = '#e8b33c'
const GRID = '#23262c'
const MUTED = '#6b7280'

const CHART_H = 320
const PAD = { top: 18, right: 20, bottom: 42, left: 50 }
const MIN_RADIUS = 2.4
const MAX_RADIUS = 15
const CAP_QUANTILE = 0.98
const TOOLTIP_MARGIN = 112

function niceStep(raw: number): number {
  if (!(raw > 0)) return 1
  const power = Math.pow(10, Math.floor(Math.log10(raw)))
  const fraction = raw / power
  const nice = [1, 2, 2.5, 5, 10].find((step) => fraction <= step) ?? 10
  return nice * power
}

/**
 * A readable axis covering ~98% of the values. Anything beyond the last
 * tick gets pinned to the edge as a dashed ring, so a few extreme players
 * never flatten everyone else into a line.
 */
function niceDomain(values: number[], includeZero: boolean): Domain {
  if (values.length === 0) return { min: 0, max: 1, ticks: [0, 1] }

  const sorted = [...values].sort((a, b) => a - b)
  const capIndex = Math.min(
    sorted.length - 1,
    Math.floor(CAP_QUANTILE * (sorted.length - 1)),
  )
  const lo = includeZero ? 0 : sorted[0]
  const hi = Math.max(sorted[capIndex], lo + 1e-9)

  const step = niceStep((hi - lo) / 5)
  const min = Math.floor(lo / step) * step
  const max = Math.max(Math.ceil(hi / step) * step, min + step)

  const ticks: number[] = []
  for (let value = min; value <= max + step / 2; value += step) {
    ticks.push(Math.round(value * 1e6) / 1e6)
  }

  return { min, max, ticks }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function buildChart(props: Props): { config: Config; points: Point[] } {
  if (props.discipline === 'batting') {
    const { rows, minBalls, minOuts } = props
    return {
      config: {
        title: 'Strike rate vs average',
        xLabel: 'Strike rate',
        yLabel: 'Average',
        xFormat: (value) => fmt(value),
        yFormat: (value) => fmt(value),
        xZero: false,
        yZero: true,
        note: `Minimum ${fmtInt(minBalls)} balls, ${fmtInt(minOuts)} ${minOuts === 1 ? 'out' : 'outs'}`,
        empty: 'No qualified batters for these filters.',
      },
      points: rows.map(({ id, name, stats }) => ({
        id,
        name,
        x: stats.sr,
        y: stats.avg,
        size: stats.runs,
        detail: `${fmtInt(stats.runs)} runs · ${fmtInt(stats.balls)} balls`,
      })),
    }
  }

  const { rows, minBalls, minWickets } = props
  return {
    config: {
      title: 'Economy vs average',
      xLabel: 'Economy',
      yLabel: 'Average',
      xFormat: (value) => fmt(value),
      yFormat: (value) => fmt(value),
      xZero: false,
      yZero: true,
      note: `Minimum ${fmtInt(minBalls)} balls, ${fmtInt(minWickets)} ${minWickets === 1 ? 'wicket' : 'wickets'}`,
      empty: 'No qualified bowlers for these filters.',
    },
    points: rows.map(({ id, name, stats }) => ({
      id,
      name,
      x: stats.economy,
      y: stats.average,
      size: stats.wickets,
      detail: `${fmtInt(stats.wickets)} wickets · ${fmtInt(stats.balls)} balls`,
    })),
  }
}

/**
 * Scatter of two rates per player; bubble area shows volume (runs or
 * wickets). Hover for exact values, click to open the player.
 */
export default function ScatterChart(props: Props) {
  const navigate = useNavigate()
  const { config, points } = buildChart(props)
  const hasPoints = points.length > 0

  const [activeId, setActiveId] = useState<number | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(720)

  // Clear any hovered bubble when the pool changes (new filter or discipline).
  useEffect(() => {
    setActiveId(null)
  }, [props.rows, props.discipline])

  // Measure the real pixel width so axis labels stay ~10px on phones.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const update = () => setChartWidth(Math.max(280, Math.round(el.clientWidth)))
    update()

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasPoints])

  const xDomain = niceDomain(points.map((point) => point.x), config.xZero)
  const yDomain = niceDomain(points.map((point) => point.y), config.yZero)

  const innerW = chartWidth - PAD.left - PAD.right
  const innerH = CHART_H - PAD.top - PAD.bottom
  const baseline = PAD.top + innerH

  const xPos = (value: number) =>
    PAD.left +
    ((clamp(value, xDomain.min, xDomain.max) - xDomain.min) /
      (xDomain.max - xDomain.min)) *
      innerW
  const yPos = (value: number) =>
    PAD.top +
    innerH -
    ((clamp(value, yDomain.min, yDomain.max) - yDomain.min) /
      (yDomain.max - yDomain.min)) *
      innerH

  const maxSize = Math.max(...points.map((point) => point.size), 1)
  const drawn = points
    .map((point) => ({
      ...point,
      cx: xPos(point.x),
      cy: yPos(point.y),
      r:
        MIN_RADIUS +
        (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(Math.max(point.size, 0) / maxSize),
      offScale:
        point.x < xDomain.min ||
        point.x > xDomain.max ||
        point.y < yDomain.min ||
        point.y > yDomain.max,
    }))
    .sort((a, b) => b.r - a.r)

  const offScaleCount = drawn.filter((point) => point.offScale).length
  const active = drawn.find((point) => point.id === activeId) ?? null

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          {config.title}
        </span>
        <span className="text-[11px] tabular-nums text-mute">{config.note}</span>
      </div>

      {!hasPoints ? (
        <p className="px-4 py-8 text-sm text-mute">{config.empty}</p>
      ) : (
        <>
          <div className="px-1 pt-3 sm:px-3">
            <div ref={wrapRef} className="relative">
              <svg
                width={chartWidth}
                height={CHART_H}
                viewBox={`0 0 ${chartWidth} ${CHART_H}`}
                className="block select-none"
                role="img"
                aria-label={`${config.title} scatter plot`}
              >
                {yDomain.ticks.map((tick) => (
                  <g key={tick}>
                    <line
                      x1={PAD.left}
                      x2={chartWidth - PAD.right}
                      y1={yPos(tick)}
                      y2={yPos(tick)}
                      stroke={GRID}
                      strokeWidth="1"
                    />
                    <text
                      x={PAD.left - 8}
                      y={yPos(tick)}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize="10"
                      fill={MUTED}
                    >
                      {String(tick)}
                    </text>
                  </g>
                ))}

                {xDomain.ticks.map((tick) => (
                  <text
                    key={tick}
                    x={xPos(tick)}
                    y={baseline + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill={MUTED}
                  >
                    {String(tick)}
                  </text>
                ))}

                <text
                  x={PAD.left + innerW / 2}
                  y={CHART_H - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={MUTED}
                >
                  {config.xLabel}
                </text>
                <text
                  transform={`translate(12 ${PAD.top + innerH / 2}) rotate(-90)`}
                  textAnchor="middle"
                  fontSize="10"
                  fill={MUTED}
                >
                  {config.yLabel}
                </text>

                {/* Transparent catcher: moving off a bubble clears the tooltip. */}
                <rect
                  x={PAD.left}
                  y={PAD.top}
                  width={innerW}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setActiveId(null)}
                />

                {drawn.map((point) => {
                  const isActive = point.id === activeId
                  return (
                    <circle
                      key={point.id}
                      cx={point.cx}
                      cy={point.cy}
                      r={point.r}
                      fill={point.offScale ? 'none' : ACCENT}
                      fillOpacity={isActive ? 0.85 : 0.3}
                      stroke={ACCENT}
                      strokeOpacity={isActive ? 1 : 0.85}
                      strokeWidth={isActive ? 1.6 : 1}
                      strokeDasharray={point.offScale ? '2 2' : undefined}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveId(point.id)}
                      onClick={() => navigate(`/players/${point.id}`)}
                    />
                  )
                })}
              </svg>

              {active && (
                <div
                  className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line-strong bg-ink-850 px-2.5 py-1.5 shadow-lg shadow-black/40"
                  style={{
                    left: clamp(
                      active.cx,
                      TOOLTIP_MARGIN,
                      chartWidth - TOOLTIP_MARGIN,
                    ),
                    top:
                      active.cy < 64
                        ? active.cy + active.r + 8
                        : active.cy - active.r - 8,
                    transform:
                      active.cy < 64
                        ? 'translate(-50%, 0)'
                        : 'translate(-50%, -100%)',
                  }}
                >
                  <p className="max-w-[200px] truncate text-[12px] font-medium text-chalk">
                    {active.name}
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-dim">
                    {config.xLabel} {config.xFormat(active.x)} · {config.yLabel}{' '}
                    {config.yFormat(active.y)}
                  </p>
                  <p className="text-[10px] tabular-nums text-mute">
                    {active.detail}
                  </p>
                </div>
              )}
            </div>
          </div>

          <p className="border-t border-line px-4 py-2.5 text-[11px] text-mute">
            Click a bubble to open the player.
            {offScaleCount > 0 &&
              ` ${offScaleCount} extreme ${
                offScaleCount === 1 ? 'value is' : 'values are'
              } pinned to the edge (dashed).`}
          </p>
        </>
      )}
    </section>
  )
}