import { useEffect, useRef, useState } from 'react'
import { fmt, fmtInt } from '../lib/format'
import type { ChaseBucket } from '../api/types'

const ACCENT = '#e8b33c'
const GRID = '#23262c'
const INK = '#101114'
const MUTED = '#6b7280'

const CHART_H = 260
const PAD = { top: 22, right: 18, bottom: 42, left: 46 }
const Y_TICKS = [0, 25, 50, 75, 100]
const TOOLTIP_MARGIN = 94

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

type Props = { rows: ChaseBucket[] }

export default function ChaseWinChart({ rows }: Props) {
  const total = rows.reduce((sum, row) => sum + row.situations, 0)
  const shown = rows.filter((row) => row.situations > 0)
  const hasRows = shown.length > 0

  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(720)

  useEffect(() => {
    setActiveIndex(null)
  }, [rows])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const update = () => setChartWidth(Math.max(280, Math.round(el.clientWidth)))
    update()

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasRows])

  const innerW = chartWidth - PAD.left - PAD.right
  const innerH = CHART_H - PAD.top - PAD.bottom
  const baseline = PAD.top + innerH

  const xAt = (index: number) =>
    PAD.left + ((index + 0.5) / Math.max(shown.length, 1)) * innerW
  const yAt = (value: number) =>
    PAD.top + innerH - (clamp(value, 0, 100) / 100) * innerH

  const points = shown.map((row, index) => ({
    row,
    x: xAt(index),
    y: yAt(row.winPct),
  }))

  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
    )
    .join(' ')

  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseline} L ${points[0].x.toFixed(1)} ${baseline} Z`
    : ''

  const active = activeIndex !== null ? (points[activeIndex] ?? null) : null

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          Win % by required rate
        </span>
        <span className="text-[11px] tabular-nums text-mute">
          {fmtInt(total)} situations
        </span>
      </div>

      {!hasRows ? (
        <p className="px-4 py-8 text-sm text-mute">
          No situations to plot for these filters.
        </p>
      ) : (
        <>
          <div className="px-1 pt-3 sm:px-3">
            <div
              ref={wrapRef}
              className="relative"
              onMouseLeave={() => setActiveIndex(null)}
            >
              <svg
                width={chartWidth}
                height={CHART_H}
                viewBox={`0 0 ${chartWidth} ${CHART_H}`}
                className="block select-none"
                role="img"
                aria-label="Win percentage by required run rate"
              >
                <defs>
                  <linearGradient id="ciq-chase-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={ACCENT} stopOpacity="0.3" />
                    <stop offset="1" stopColor={ACCENT} stopOpacity="0" />
                  </linearGradient>
                </defs>

                {Y_TICKS.map((tick) => (
                  <g key={tick}>
                    <line
                      x1={PAD.left}
                      x2={chartWidth - PAD.right}
                      y1={yAt(tick)}
                      y2={yAt(tick)}
                      stroke={GRID}
                      strokeWidth="1"
                    />
                    <text
                      x={PAD.left - 8}
                      y={yAt(tick)}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize="10"
                      fill={MUTED}
                    >
                      {`${tick}%`}
                    </text>
                  </g>
                ))}

                {active && (
                  <line
                    x1={active.x}
                    x2={active.x}
                    y1={PAD.top}
                    y2={baseline}
                    stroke={ACCENT}
                    strokeOpacity="0.3"
                    strokeWidth="1"
                  />
                )}

                {areaPath && <path d={areaPath} fill="url(#ciq-chase-area)" />}

                {points.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={ACCENT}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {points.map((point, index) => {
                  const isActive = index === activeIndex
                  return (
                    <g key={point.row.label}>
                      {isActive && (
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="8"
                          fill="none"
                          stroke={ACCENT}
                          strokeOpacity="0.45"
                          strokeWidth="1.5"
                        />
                      )}
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="4"
                        fill={ACCENT}
                        stroke={INK}
                        strokeWidth="1.5"
                      />
                    </g>
                  )
                })}

                {shown.map((row, index) => (
                  <text
                    key={row.label}
                    x={xAt(index)}
                    y={baseline + 18}
                    textAnchor="middle"
                    fontSize="10"
                    fill={MUTED}
                  >
                    {row.label}
                  </text>
                ))}

                <text
                  x={PAD.left + innerW / 2}
                  y={CHART_H - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fill={MUTED}
                >
                  Required run rate (runs per over)
                </text>

                {/* One hover / tap target per rate band, so points are easy to hit. */}
                {shown.map((row, index) => {
                  const band = innerW / shown.length
                  return (
                    <rect
                      key={row.label}
                      x={PAD.left + index * band}
                      y={PAD.top}
                      width={band}
                      height={innerH}
                      fill="transparent"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => setActiveIndex(index)}
                    />
                  )
                })}
              </svg>

              {active && (
                <div
                  className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line-strong bg-ink-850 px-2.5 py-1.5 shadow-lg shadow-black/40"
                  style={{
                    left: clamp(active.x, TOOLTIP_MARGIN, chartWidth - TOOLTIP_MARGIN),
                    top: active.y < 72 ? active.y + 14 : active.y - 14,
                    transform:
                      active.y < 72
                        ? 'translate(-50%, 0)'
                        : 'translate(-50%, -100%)',
                  }}
                >
                  <p className="text-[12px] font-medium text-chalk">
                    {active.row.label} runs per over
                  </p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-dim">
                    {fmt(active.row.winPct, 1)}% won · {fmtInt(active.row.situations)}{' '}
                    situations
                  </p>
                </div>
              )}
            </div>
          </div>

          <p className="border-t border-line px-4 py-2.5 text-[11px] text-mute">
            Hover or tap a point to see how many situations it covers.
          </p>
        </>
      )}
    </section>
  )
}