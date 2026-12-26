import { useEffect, useRef, useState } from 'react'
import type { MatchInnings, MatchOver } from '../api/types'
import { teamBrand } from '../lib/teams'
import TeamCrest from './TeamCrest'

const ACCENT = '#e8b33c'
const GRID = '#23262c'
const BASELINE = '#31353d'
const MUTED = '#6b7280'
const WICKET = '#edeef0'

const PLOT_H = 72
const PAD_LEFT = 34
const PAD_RIGHT = 10
const TOOLTIP_MARGIN = 140

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

/** 108 legal balls -> "18", 61 -> "10.1". */
function oversText(balls: number) {
  const overs = Math.floor(balls / 6)
  const rem = balls % 6
  return rem === 0 ? `${overs}` : `${overs}.${rem}`
}

/** Round the top and pick a tick step so the y-axis has 2–4 intervals. */
function niceScale(maxValue: number) {
  const value = Math.max(4, maxValue)
  for (const step of [2, 4, 5, 10, 20]) {
    const top = Math.ceil(value / step) * step
    const intervals = top / step
    if (intervals >= 2 && intervals <= 4) return { max: top, step }
  }
  return { max: Math.ceil(value / 20) * 20, step: 20 }
}

type Props = { innings: MatchInnings[] }

type Active = { row: string; slot: number } | null

export default function ManhattanChart({ innings }: Props) {
  const hasRows = innings.length > 0
  const [active, setActive] = useState<Active>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(720)

  useEffect(() => {
    setActive(null)
  }, [innings])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const update = () => setChartWidth(Math.max(280, Math.round(el.clientWidth)))
    update()

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasRows])

  if (!hasRows) {
    return (
      <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
            Manhattan
          </span>
        </div>
        <p className="px-4 py-8 text-sm text-mute">No innings to plot.</p>
      </section>
    )
  }

  const allOvers = innings.flatMap((inning) => inning.overs)
  const scale = niceScale(
    allOvers.reduce((max, over) => Math.max(max, over.runs), 0),
  )

  const ticks: number[] = []
  for (let tick = 0; tick <= scale.max; tick += scale.step) ticks.push(tick)

  const slots = Math.max(20, ...allOvers.map((over) => over.over + 1))
  const topPad = Math.max(
    14,
    ...allOvers
      .filter((over) => over.wickets > 0)
      .map((over) => {
        const barH = (over.runs / scale.max) * PLOT_H
        return Math.ceil(barH + 12 + (over.wickets - 1) * 7 - PLOT_H)
      }),
  )

  const innerW = chartWidth - PAD_LEFT - PAD_RIGHT
  const slotW = innerW / slots
  const barW = clamp(slotW * 0.62, 3, 32)
  const baseline = topPad + PLOT_H

  const xTicks: number[] = []
  for (let over = 1; over <= slots; over += 1) {
    if (over === 1 || over === slots || over % 5 === 0) xTicks.push(over)
  }

  const overText = (over: MatchOver) =>
    `Over ${over.over + 1}: ${over.runs} ${over.runs === 1 ? 'run' : 'runs'}, ${
      over.wickets
    } ${over.wickets === 1 ? 'wicket' : 'wickets'}, score ${over.cumRuns}/${
      over.cumWickets
    }`

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          Manhattan
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-mute">
          <span className="h-1.5 w-1.5 rounded-full bg-chalk" />
          Wicket · runs per over
        </span>
      </div>

      <div className="px-1 pt-2 pb-1 sm:px-3">
        <div ref={wrapRef}>
          <div className="space-y-1.5">
            {innings.map((inning, index) => {
              const rowKey = `${inning.isSuperOver ? 'so' : 'main'}-${inning.inning}`
              const colour = teamBrand(inning.team.shortName)?.mark ?? ACCENT
              const isLast = index === innings.length - 1
              const isSuperStart =
                inning.isSuperOver &&
                index > 0 &&
                !innings[index - 1].isSuperOver
              const svgH = topPad + PLOT_H + (isLast ? 24 : 8)
              const activeSlot = active?.row === rowKey ? active.slot : null
              const activeOver =
                activeSlot !== null
                  ? (inning.overs.find((over) => over.over === activeSlot) ??
                    null)
                  : null

              let tooltip: {
                text: string
                left: number
                top: number
                transform: string
              } | null = null

              if (activeOver) {
                const barH = (activeOver.runs / scale.max) * PLOT_H
                const barTop = baseline - barH
                const centerX = PAD_LEFT + (activeOver.over + 0.5) * slotW
                const below = barTop < 58
                tooltip = {
                  text: overText(activeOver),
                  left: clamp(
                    centerX,
                    TOOLTIP_MARGIN,
                    chartWidth - TOOLTIP_MARGIN,
                  ),
                  top: below ? barTop + 10 : barTop - 8,
                  transform: below
                    ? 'translate(-50%, 0)'
                    : 'translate(-50%, -100%)',
                }
              }

              return (
                <div
                  key={rowKey}
                  className={
                    isSuperStart ? 'mt-4 border-t border-line pt-3' : ''
                  }
                >
                  <div className="flex items-baseline justify-between gap-3 px-3 pb-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <TeamCrest team={inning.team.shortName} size={22} />
                      <span className="text-[12px] font-medium text-chalk">
                        {inning.team.shortName}
                      </span>
                      <span className="truncate text-[11px] text-mute">
                        {inning.label}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-dim">
                      {inning.runs}/{inning.wickets}{' '}
                      <span className="text-mute">
                        ({oversText(inning.legalBalls)})
                      </span>
                    </span>
                  </div>

                  <div
                    className="relative"
                    onMouseLeave={() =>
                      setActive((current) =>
                        current?.row === rowKey ? null : current,
                      )
                    }
                  >
                    <svg
                      width={chartWidth}
                      height={svgH}
                      viewBox={`0 0 ${chartWidth} ${svgH}`}
                      className="block select-none"
                      role="img"
                      aria-label={`${inning.team.name} ${inning.label}: ${inning.runs} for ${inning.wickets}, runs by over`}
                    >
                      {ticks.map((tick) => {
                        const y = baseline - (tick / scale.max) * PLOT_H
                        return (
                          <g key={tick}>
                            <line
                              x1={PAD_LEFT}
                              x2={chartWidth - PAD_RIGHT}
                              y1={y}
                              y2={y}
                              stroke={tick === 0 ? BASELINE : GRID}
                              strokeWidth="1"
                            />
                            <text
                              x={PAD_LEFT - 6}
                              y={y}
                              textAnchor="end"
                              dominantBaseline="middle"
                              fontSize="9"
                              fill={MUTED}
                            >
                              {tick}
                            </text>
                          </g>
                        )
                      })}

                      {activeSlot !== null && (
                        <rect
                          x={PAD_LEFT + activeSlot * slotW}
                          y={topPad}
                          width={slotW}
                          height={PLOT_H}
                          rx="2"
                          fill={ACCENT}
                          fillOpacity="0.08"
                        />
                      )}

                      {inning.overs.map((over) => {
                        const barH = (over.runs / scale.max) * PLOT_H
                        const x =
                          PAD_LEFT + over.over * slotW + (slotW - barW) / 2
                        const y = baseline - barH
                        const centerX = PAD_LEFT + (over.over + 0.5) * slotW
                        const isActive = activeSlot === over.over
                        return (
                          <g key={over.over}>
                            {barH > 0 && (
                              <rect
                                x={x}
                                y={y}
                                width={barW}
                                height={barH}
                                rx={Math.min(2.5, barW / 2)}
                                fill={colour}
                                fillOpacity={isActive ? 1 : 0.85}
                              />
                            )}
                            {Array.from({ length: over.wickets }, (_, dot) => (
                              <circle
                                key={dot}
                                cx={centerX}
                                cy={baseline - barH - 6 - dot * 7}
                                r="2.4"
                                fill={WICKET}
                              />
                            ))}
                          </g>
                        )
                      })}

                      {isLast &&
                        xTicks.map((overNo) => (
                          <text
                            key={overNo}
                            x={PAD_LEFT + (overNo - 0.5) * slotW}
                            y={baseline + 17}
                            textAnchor="middle"
                            fontSize="10"
                            fill={MUTED}
                          >
                            {overNo}
                          </text>
                        ))}

                      {isLast && (
                        <text x={1} y={baseline + 17} fontSize="9" fill={MUTED}>
                          Over
                        </text>
                      )}

                      {/* One wide hit area per played over. */}
                      {inning.overs.map((over) => {
                        const single = inning.overs.length === 1
                        const x = single
                          ? PAD_LEFT
                          : PAD_LEFT + over.over * slotW
                        const width = single ? innerW : slotW
                        return (
                          <rect
                            key={over.over}
                            x={x}
                            y={0}
                            width={width}
                            height={baseline + 6}
                            fill="transparent"
                            onMouseEnter={() =>
                              setActive({ row: rowKey, slot: over.over })
                            }
                            onMouseLeave={() =>
                              setActive((current) =>
                                current?.row === rowKey &&
                                current.slot === over.over
                                  ? null
                                  : current,
                              )
                            }
                            onClick={() =>
                              setActive({ row: rowKey, slot: over.over })
                            }
                          />
                        )
                      })}
                    </svg>

                    {tooltip && (
                      <div
                        className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line-strong bg-ink-850 px-2.5 py-1.5 text-[12px] text-chalk shadow-lg shadow-black/40"
                        style={{
                          left: tooltip.left,
                          top: tooltip.top,
                          transform: tooltip.transform,
                        }}
                      >
                        {tooltip.text}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <p className="border-t border-line px-4 py-2.5 text-[11px] text-mute">
        Each bar is one over, its height the runs scored in it; dots mark
        wickets, stacked upward when more than one falls. Hover or tap an over
        for its runs, wickets and the score at the end of it.
      </p>
    </section>
  )
}