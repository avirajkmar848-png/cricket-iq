import { useEffect, useRef, useState } from 'react'
import type { MatchBall, MatchInnings } from '../api/types'
import TeamCrest from './TeamCrest'

/** 108 legal balls -> "18", 61 -> "10.1". */
function oversText(balls: number) {
  const overs = Math.floor(balls / 6)
  const rem = balls % 6
  return rem === 0 ? `${overs}` : `${overs}.${rem}`
}

/** MatchBall -> the short text inside the pill. */
function pillText(ball: MatchBall) {
  if (ball.isWicket) return 'W'
  if (ball.isWide) return 'wd'
  if (ball.isNoBall) return 'nb'
  if (ball.totalRuns === 0) return '•'
  return String(ball.totalRuns)
}

/** Full hover text: "Over 17.3, Arshad Khan to V Kohli, 6 runs". */
function ballText(ball: MatchBall) {
  const parts = [
    `Over ${ball.over}.${ball.ballInOver}`,
    `${ball.bowler} to ${ball.batter}`,
    ball.totalRuns === 0
      ? 'no run'
      : `${ball.totalRuns} ${ball.totalRuns === 1 ? 'run' : 'runs'}`,
  ]
  if (ball.isWide) parts.push('wide')
  if (ball.isNoBall) parts.push('no ball')
  if (!ball.isWide && !ball.isNoBall && ball.extras > 0) parts.push('extras')
  if (ball.isWicket) parts.push(ball.wicketKind ?? 'wicket')
  return parts.join(', ')
}

/** Pill colours by outcome: wicket, extra, dot, boundary, or plain runs. */
function pillTone(ball: MatchBall) {
  if (ball.isWicket) return 'border-rose-400/40 bg-rose-400/10 text-rose-400'
  if (ball.isWide || ball.isNoBall)
    return 'border-dashed border-line-strong bg-ink-950 text-dim'
  if (ball.totalRuns === 0) return 'border-line bg-ink-850 text-mute'
  if (ball.batRuns >= 4) return 'border-accent/40 bg-accent/10 text-accent'
  return 'border-line-strong bg-ink-850 text-chalk'
}

type OverGroup = { over: number; balls: MatchBall[]; runs: number }

function groupByOver(deliveries: MatchBall[]) {
  const groups: OverGroup[] = []
  for (const ball of deliveries) {
    let group = groups[groups.length - 1]
    if (!group || group.over !== ball.over) {
      group = { over: ball.over, balls: [], runs: 0 }
      groups.push(group)
    }
    group.balls.push(ball)
    group.runs += ball.totalRuns
  }
  return groups
}

type ActiveTip = {
  key: string
  text: string
  x: number
  y: number
} | null

type Props = { innings: MatchInnings[] }

const PILL =
  'inline-flex h-7 min-w-[27px] items-center justify-center rounded-full border px-1 text-[11px] font-medium leading-none tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60'

export default function BallTimeline({ innings }: Props) {
  const hasRows = innings.length > 0
  const [active, setActive] = useState<ActiveTip>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setActive(null)
  }, [innings])

  if (!hasRows) {
    return (
      <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
            Ball by ball
          </span>
        </div>
        <p className="px-4 py-8 text-sm text-mute">No deliveries to show.</p>
      </section>
    )
  }

  const showTip = (key: string, text: string, el: HTMLElement) => {
    const wrap = wrapRef.current
    if (!wrap) return
    const wrapRect = wrap.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    setActive({
      key,
      text,
      x: rect.left - wrapRect.left + rect.width / 2,
      y: rect.top - wrapRect.top,
    })
  }

  const wrapWidth = wrapRef.current?.clientWidth ?? 0
  const half = Math.min(160, Math.max(0, wrapWidth / 2 - 8))
  const tipLeft = active
    ? Math.min(Math.max(active.x, half), Math.max(half, wrapWidth - half))
    : 0
  const tipBelow = active !== null && active.y < 88

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          Ball by ball
        </span>
        <span className="text-[11px] text-mute">Every delivery, in order</span>
      </div>

      <div ref={wrapRef} className="relative">
        {innings.map((inning, index) => {
          const rowKey = `${inning.isSuperOver ? 'so' : 'main'}-${inning.inning}`
          const groups = groupByOver(inning.deliveries)

          return (
            <div
              key={rowKey}
              className={`${index > 0 ? 'border-t border-line' : ''} ${
                inning.isSuperOver ? 'bg-ink-950/30' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3 px-3 pt-3 pb-2 sm:px-4">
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

              {groups.length === 0 ? (
                <p className="px-3 pb-3 text-xs text-mute sm:px-4">
                  No deliveries.
                </p>
              ) : (
                <div className="space-y-1.5 px-3 pb-3 sm:px-4 sm:pb-4">
                  {groups.map((group) => (
                    <div
                      key={group.over}
                      className="flex items-start gap-1.5 sm:gap-3"
                    >
                      <span className="w-11 shrink-0 whitespace-nowrap pt-1.5 text-[10px] text-mute tabular-nums sm:w-14">
                        Over {group.over + 1}
                      </span>

                      <div className="flex flex-1 flex-wrap items-center gap-1.5">
                        {group.balls.map((ball) => {
                          const key = String(ball.id)
                          const text = ballText(ball)
                          const isActive = active?.key === key
                          return (
                            <button
                              key={`${rowKey}-${ball.id}`}
                              type="button"
                              aria-label={text}
                              className={`${PILL} ${pillTone(ball)} ${
                                isActive
                                  ? 'ring-2 ring-accent/60 ring-offset-1 ring-offset-ink-900'
                                  : ''
                              }`}
                              onMouseEnter={(event) =>
                                showTip(key, text, event.currentTarget)
                              }
                              onMouseLeave={() =>
                                setActive((current) =>
                                  current?.key === key ? null : current,
                                )
                              }
                              onFocus={(event) =>
                                showTip(key, text, event.currentTarget)
                              }
                              onBlur={() =>
                                setActive((current) =>
                                  current?.key === key ? null : current,
                                )
                              }
                              onClick={(event) =>
                                showTip(key, text, event.currentTarget)
                              }
                            >
                              {pillText(ball)}
                            </button>
                          )
                        })}
                      </div>

                      <span className="w-10 shrink-0 whitespace-nowrap pt-1.5 text-right text-[10px] text-mute tabular-nums sm:w-14">
                        {group.runs} {group.runs === 1 ? 'run' : 'runs'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {active && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-20 w-max rounded-md border border-line-strong bg-ink-850 px-2.5 py-1.5 text-[12px] leading-snug text-chalk shadow-lg shadow-black/40"
            style={{
              left: tipLeft,
              top: tipBelow ? active.y + 36 : active.y - 8,
              transform: tipBelow
                ? 'translate(-50%, 0)'
                : 'translate(-50%, -100%)',
              maxWidth: 'min(320px, calc(100% - 16px))',
            }}
          >
            {active.text}
          </div>
        )}
      </div>

      <p className="border-t border-line px-4 py-2.5 text-[11px] leading-relaxed text-mute">
        Each pill is one delivery. Over rows are numbered from 1; hover
        coordinates use cricket notation, so 17.3 is the third delivery of the
        18th over. Gold marks a batter&apos;s four or six, dashed pills are
        wides and no-balls, and rose is a wicket. Hover or tap a pill for
        bowler, batter, runs and dismissal.
      </p>
    </section>
  )
}