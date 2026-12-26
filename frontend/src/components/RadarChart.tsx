import { useEffect, useRef, useState } from 'react'
import { fmt, fmtInt } from '../lib/format'
import type { RadarAxis, RadarResponse, RadarValue } from '../api/types'

const ACCENT = '#e8b33c'
const RIVAL = '#c6cad1'
const GRID = '#23262c'
const INK = '#101114'
const MUTED = '#6b7280'

const CHART_H = 344
const RINGS = [25, 50, 75, 100]
const TOOLTIP_MARGIN = 120

const SHORT_LABELS: Record<string, string> = {
  sixesPer100: 'Sixes / 100',
}

type Point = { x: number; y: number }

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function axisLabel(axis: RadarAxis) {
  return SHORT_LABELS[axis.key] ?? axis.label
}

function requirementText(data: RadarResponse) {
  if (data.discipline === 'batting') {
    const outs = data.minimum.outs ?? 1
    return `${data.minimum.balls} balls and ${outs} ${outs === 1 ? 'out' : 'outs'}`
  }

  const wickets = data.minimum.wickets ?? 1
  return `${data.minimum.balls} balls and ${wickets} ${wickets === 1 ? 'wicket' : 'wickets'}`
}

function ordinal(value: number) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return `${value}st`
  if (mod10 === 2 && mod100 !== 12) return `${value}nd`
  if (mod10 === 3 && mod100 !== 13) return `${value}rd`
  return `${value}th`
}

function valueText(axis: RadarAxis, entry: RadarValue) {
  if (!entry) return '—'
  if (axis.format === 'int') return fmtInt(entry.value)
  return `${fmt(entry.value)}${axis.key.endsWith('Pct') ? '%' : ''}`
}

function CardHeader({ poolSize, noun }: { poolSize: number; noun: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
      <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
        Percentile profile
      </span>
      <span className="text-[11px] tabular-nums text-mute">
        {fmtInt(poolSize)} qualified {noun}
      </span>
    </div>
  )
}

type Props = { data: RadarResponse }

export default function RadarChart({ data }: Props) {
  const sideReady = (side: 'a' | 'b') =>
    data[side].qualified && data.axes.every((axis) => axis[side] !== null)
  const aReady = sideReady('a')
  const bReady = sideReady('b')
  const ready = aReady && bReady && data.axes.length >= 3

  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(460)

  useEffect(() => {
    setActiveIndex(null)
  }, [data])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const update = () => setChartWidth(Math.max(280, Math.round(el.clientWidth)))
    update()

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ready])

  const noun = data.discipline === 'batting' ? 'batters' : 'bowlers'

  if (!ready) {
    const missing: string[] = []
    if (!aReady) missing.push(data.a.name)
    if (!bReady) missing.push(data.b.name)

    return (
      <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
        <CardHeader poolSize={data.poolSize} noun={noun} />
        <div className="px-4 py-8">
          <p className="text-sm text-dim">
            {missing.join(' and ')}{' '}
            {missing.length > 1 ? "don't" : "doesn't"} meet the minimum sample
            for this selection ({requirementText(data)}).
          </p>
          <p className="mt-1 text-[12px] text-mute">
            Pick another season or player to see the percentile profile.
          </p>
        </div>
      </section>
    )
  }

  const axes = data.axes
  const count = axes.length
  const cx = chartWidth / 2
  const cy = CHART_H / 2 - 2
  const radius = clamp(Math.min(chartWidth / 2 - 76, 128), 50, 128)

  const angleAt = (index: number) =>
    -Math.PI / 2 + (index * 2 * Math.PI) / count

  const pointAt = (index: number, percentile: number): Point => {
    const angle = angleAt(index)
    const distance = radius * (clamp(percentile, 0, 100) / 100)
    return {
      x: cx + Math.cos(angle) * distance,
      y: cy + Math.sin(angle) * distance,
    }
  }

  const polygonFor = (side: 'a' | 'b') =>
    axes
      .map((axis, index) => {
        const point = pointAt(index, axis[side]?.percentile ?? 0)
        return `${point.x.toFixed(1)},${point.y.toFixed(1)}`
      })
      .join(' ')

  let active: {
    axis: RadarAxis
    outer: Point
    a: Point
    b: Point
  } | null = null

  if (activeIndex !== null) {
    const axis = axes[activeIndex]
    const aEntry = axis?.a
    const bEntry = axis?.b
    if (axis && aEntry && bEntry) {
      active = {
        axis,
        outer: pointAt(activeIndex, 100),
        a: pointAt(activeIndex, aEntry.percentile),
        b: pointAt(activeIndex, bEntry.percentile),
      }
    }
  }

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <CardHeader poolSize={data.poolSize} noun={noun} />

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 px-4 pt-4 text-[12px]">
        <span className="inline-flex max-w-full items-center gap-1.5 text-chalk">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
          <span className="truncate">{data.a.name}</span>
        </span>
        <span className="inline-flex max-w-full items-center gap-1.5 text-chalk">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-slate-300" />
          <span className="truncate">{data.b.name}</span>
        </span>
      </div>

      <div className="px-1 pt-2 sm:px-3">
        <div
          ref={wrapRef}
          className="relative mx-auto w-full max-w-[480px]"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <svg
            width={chartWidth}
            height={CHART_H}
            viewBox={`0 0 ${chartWidth} ${CHART_H}`}
            className="block select-none"
            role="img"
            aria-label={`Percentile radar comparing ${data.a.name} and ${data.b.name}`}
          >
            {RINGS.map((ring) => (
              <circle
                key={ring}
                cx={cx}
                cy={cy}
                r={(radius * ring) / 100}
                fill="none"
                stroke={GRID}
                strokeWidth={ring === 100 ? 1.3 : 1}
              />
            ))}

            {axes.map((axis, index) => {
              const outer = pointAt(index, 100)
              return (
                <line
                  key={axis.key}
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={GRID}
                  strokeWidth="1"
                />
              )
            })}

            {RINGS.map((ring) => (
              <text
                key={ring}
                x={cx - 5}
                y={cy - (radius * ring) / 100 + 3}
                textAnchor="end"
                fontSize="9"
                fill={MUTED}
              >
                {ring}
              </text>
            ))}

            {active && (
              <line
                x1={cx}
                y1={cy}
                x2={active.outer.x}
                y2={active.outer.y}
                stroke={ACCENT}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            )}

            <polygon
              points={polygonFor('b')}
              fill={RIVAL}
              fillOpacity="0.07"
              stroke={RIVAL}
              strokeWidth="1.8"
              strokeDasharray="5 4"
              strokeLinejoin="round"
            />
            <polygon
              points={polygonFor('a')}
              fill={ACCENT}
              fillOpacity="0.16"
              stroke={ACCENT}
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {axes.map((axis, index) => {
              const aPoint = pointAt(index, axis.a?.percentile ?? 0)
              const bPoint = pointAt(index, axis.b?.percentile ?? 0)
              return (
                <g key={axis.key}>
                  <circle
                    cx={bPoint.x}
                    cy={bPoint.y}
                    r="3"
                    fill={RIVAL}
                    stroke={INK}
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={aPoint.x}
                    cy={aPoint.y}
                    r="3"
                    fill={ACCENT}
                    stroke={INK}
                    strokeWidth="1.5"
                  />
                </g>
              )
            })}

            {active && (
              <>
                <circle
                  cx={active.a.x}
                  cy={active.a.y}
                  r="7"
                  fill="none"
                  stroke={ACCENT}
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                />
                <circle
                  cx={active.b.x}
                  cy={active.b.y}
                  r="7"
                  fill="none"
                  stroke={RIVAL}
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                />
              </>
            )}

            {axes.map((axis, index) => {
              const angle = angleAt(index)
              const cos = Math.cos(angle)
              const sin = Math.sin(angle)
              const lx = cx + cos * (radius + 16)
              const ly = cy + sin * (radius + 16)
              const center = Math.abs(cos) < 0.25
              const anchor = center ? 'middle' : cos > 0 ? 'start' : 'end'
              const baseline = center ? (sin < 0 ? 'auto' : 'hanging') : 'middle'

              return (
                <text
                  key={axis.key}
                  x={lx}
                  y={ly}
                  textAnchor={anchor}
                  dominantBaseline={baseline}
                  fontSize="11"
                  fill={index === activeIndex ? '#edeef0' : MUTED}
                >
                  {axisLabel(axis)}
                </text>
              )
            })}

            {/* Wide invisible spokes make the hover / tap targets forgiving. */}
            {axes.map((axis, index) => {
              const outer = pointAt(index, 100)
              return (
                <line
                  key={axis.key}
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="transparent"
                  strokeWidth="22"
                  pointerEvents="stroke"
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() =>
                    setActiveIndex((current) =>
                      current === index ? null : current,
                    )
                  }
                  onClick={() => setActiveIndex(index)}
                />
              )
            })}
          </svg>

          {active && (
            <div
              className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line-strong bg-ink-850 px-2.5 py-1.5 shadow-lg shadow-black/40"
              style={{
                left: clamp(
                  active.outer.x,
                  TOOLTIP_MARGIN,
                  chartWidth - TOOLTIP_MARGIN,
                ),
                top:
                  active.outer.y < 96
                    ? active.outer.y + 14
                    : active.outer.y - 14,
                transform:
                  active.outer.y < 96
                    ? 'translate(-50%, 0)'
                    : 'translate(-50%, -100%)',
              }}
            >
              <p className="text-[12px] font-medium text-chalk">
                {active.axis.label}
              </p>
              <div className="mt-1 space-y-0.5 text-[11px] tabular-nums">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                  <span className="max-w-[96px] truncate text-dim">
                    {data.a.name}
                  </span>
                  <span className="ml-auto pl-2 text-chalk">
                    {valueText(active.axis, active.axis.a)} ·{' '}
                    {ordinal(active.axis.a?.percentile ?? 0)} pct
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full border-2 border-slate-300" />
                  <span className="max-w-[96px] truncate text-dim">
                    {data.b.name}
                  </span>
                  <span className="ml-auto pl-2 text-chalk">
                    {valueText(active.axis, active.axis.b)} ·{' '}
                    {ordinal(active.axis.b?.percentile ?? 0)} pct
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="mt-2 border-t border-line px-4 py-2.5 text-[11px] text-mute">
        Percentile = share of qualified {noun} beaten (
        {requirementText(data)}). Further out is better; lower-is-better stats
        are reversed. Hover or tap a spoke for values.
      </p>
    </section>
  )
}