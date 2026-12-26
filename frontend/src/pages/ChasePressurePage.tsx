import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getChaseSummary } from '../api/chases'
import { fmt, fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import type { ChaseBucket, ChaseSummary } from '../api/types'
import ChaseWinChart from '../components/ChaseWinChart'

const HEAD =
  'px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-mute'
const HEAD_LEFT =
  'px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-mute'
const CELL = 'px-3 py-2 text-right text-[12px] text-dim tabular-nums'

function PressureBars({ rows }: { rows: ChaseBucket[] }) {
  const total = rows.reduce((sum, row) => sum + row.situations, 0)

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex items-center gap-3 border-b border-line px-4 py-2 text-[10px] uppercase tracking-[0.14em] text-mute">
        <span className="w-[80px] shrink-0 sm:w-[96px]">Position</span>
        <span className="flex-1" />
        <span className="w-14 shrink-0 text-right">n</span>
        <span className="w-12 shrink-0 text-right">Won</span>
      </div>

      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-[80px] shrink-0 text-[12px] text-dim tabular-nums sm:w-[96px]">
              {row.label}
            </span>

            <span className="flex h-2 min-w-0 flex-1 items-center overflow-hidden rounded-full bg-ink-850">
              <span
                className="h-full rounded-full bg-accent"
                style={{ width: `${row.winPct}%` }}
              />
            </span>

            <span className="w-14 shrink-0 text-right text-[11px] text-mute tabular-nums">
              {fmtInt(row.situations)}
            </span>
            <span className="w-12 shrink-0 text-right font-display text-[14px] font-semibold text-chalk tabular-nums">
              {fmt(row.winPct, 1)}%
            </span>
          </li>
        ))}
      </ul>

      <p className="border-t border-line px-4 py-2 text-[11px] text-mute tabular-nums">
        {fmtInt(total)} situations
      </p>
    </div>
  )
}

export default function ChasePressurePage() {
  const [params, setParams] = useSearchParams()
  const seasons = useSeasons()

  const rawSeason = Number(params.get('season'))
  const season =
    Number.isInteger(rawSeason) && rawSeason >= 2008 && rawSeason <= 2026
      ? rawSeason
      : null

  const [data, setData] = useState<ChaseSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    getChaseSummary({ season })
      .then((response) => {
        if (active) setData(response.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load chase data',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [season])

  function chooseSeason(value: string) {
    const next = new URLSearchParams(params)

    if (value) next.set('season', value)
    else next.delete('season')

    setParams(next, { replace: true })
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to="/explore"
            className="text-[10px] uppercase tracking-[0.14em] text-mute transition-colors hover:text-accent"
          >
            ← Explore
          </Link>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-chalk">
            Chase pressure
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-dim">
            How often the side batting second goes on to win, judged by the
            position it was in at the end of each over.
          </p>
        </div>

        <label className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-mute">
          Season
          <select
            value={season ?? ''}
            onChange={(event) => chooseSeason(event.target.value)}
            className="rounded-md border border-line bg-ink-900 px-2.5 py-1.5 text-[12px] normal-case tracking-normal text-chalk"
          >
            <option value="">All seasons</option>
            {seasons.map((item) => (
              <option key={item.season} value={item.season}>
                {item.season}
              </option>
            ))}
          </select>
        </label>
      </header>

      {loading && <p className="text-sm text-mute">Loading chase data…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!loading && !error && data && data.situations === 0 && (
        <p className="rounded-lg border border-line bg-ink-900 p-6 text-sm text-dim">
          No completed chase{season ? ` in ${season}` : ''} has a usable target.
        </p>
      )}

      {!loading && !error && data && data.situations > 0 && (
        <>
          <section className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
            {[
              { label: 'Completed chases', value: fmtInt(data.chases) },
              { label: 'Over-end situations', value: fmtInt(data.situations) },
              {
                label: 'Won from those positions',
                value: `${fmt(data.winPct, 1)}%`,
              },
            ].map((fact) => (
              <div key={fact.label} className="bg-ink-950 px-4 py-3.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-mute">
                  {fact.label}
                </p>
                <p className="mt-1 font-display text-[26px] font-semibold leading-none text-chalk tabular-nums">
                  {fact.value}
                </p>
              </div>
            ))}
          </section>

          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
              By required run rate
            </h2>
            <p className="mt-1.5 text-[12px] text-mute">
              Runs needed per over at the end of the over.
            </p>
            <div className="mt-3">
              <ChaseWinChart rows={data.byRequiredRate} />
            </div>
          </section>

          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
              By wickets in hand
            </h2>
            <p className="mt-1.5 text-[12px] text-mute">
              Wickets still standing at the end of the over.
            </p>
            <div className="mt-3">
              <PressureBars rows={data.byWickets} />
            </div>
          </section>

          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
              Steepest successful chases
            </h2>
            <p className="mt-1.5 text-[12px] text-mute">
              The highest rate a side survived at an over end. One line per match.
            </p>

            <div className="mt-3 overflow-x-auto rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead className="bg-ink-900">
                  <tr>
                    <th className={HEAD_LEFT}>Season</th>
                    <th className={HEAD_LEFT}>Chasing</th>
                    <th className={HEAD_LEFT}>Beat</th>
                    <th className={HEAD}>Peak RRR</th>
                    <th className={HEAD}>Wkts</th>
                    <th className={HEAD}>Balls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.steepest.map((row) => (
                    <tr key={row.matchId} className="hover:bg-ink-900/60">
                      <td className="px-3 py-2 text-[12px] text-mute tabular-nums">
                        {row.season}
                      </td>
                      <td className="px-3 py-2">
                        <Link
                          to={`/teams/${row.team.id}`}
                          className="text-[12px] text-chalk hover:text-accent"
                        >
                          {row.team.shortName}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[12px] text-dim">
                        <Link
                          to={`/teams/${row.opponent.id}`}
                          className="hover:text-accent"
                        >
                          {row.opponent.shortName}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-right font-display text-[14px] font-semibold text-accent tabular-nums">
                        {fmt(row.peakRequiredRate, 1)}
                      </td>
                      <td className={CELL}>{row.wicketsInHand}</td>
                      <td className={CELL}>{row.ballsLeft}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-2 border-t border-line pt-5 text-[11px] leading-relaxed text-mute">
            <p>
              <span className="text-dim">What counts.</span> A second innings
              whose stored target is exactly the first-innings total plus one, in
              a match with a winner — 1,195 of the 1,237 second innings in the
              archive. Rain-revised targets, ties and no-results are out.
            </p>
            <p>
              <span className="text-dim">When.</span> Positions are measured at
              the end of each over, not each ball. The innings' final over is
              dropped, because by then the result is already settled.
            </p>
            <p>
              <span className="text-dim">Required rate.</span> Runs still needed
              divided by overs remaining. Needing 30 from 5 overs is 6.00.
            </p>
          </section>
        </>
      )}
    </div>
  )
}