import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { browsePartnerships } from '../api/partnerships'
import { fmt, fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import type { PartnershipListResponse } from '../api/types'

const PAGE_SIZE = 25
const MIN_RUN_OPTIONS = [50, 100, 150, 200]
const DEFAULT_MIN_RUNS = 50

const PILL_BASE = 'rounded-lg border px-3 py-1.5 text-sm transition-colors'
const PILL_ACTIVE = 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
const PILL_IDLE =
  'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'

const BTN =
  'rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40'

const CELL = 'px-4 py-3 text-right tabular-nums text-slate-300'
const HEAD = 'px-4 py-3 text-right font-semibold'
const LINK = 'hover:text-emerald-400 hover:underline'

export default function PartnershipsPage() {
  const [params, setParams] = useSearchParams()
  const seasons = useSeasons()

  const rawSeason = Number(params.get('season'))
  const season =
    Number.isInteger(rawSeason) && rawSeason >= 2008 && rawSeason <= 2026
      ? rawSeason
      : null

  const rawMinRuns = Number(params.get('minRuns'))
  const minRuns = MIN_RUN_OPTIONS.includes(rawMinRuns)
    ? rawMinRuns
    : DEFAULT_MIN_RUNS

  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  const [response, setResponse] = useState<PartnershipListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    browsePartnerships({ season, minRuns, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (active) setResponse(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load partnerships',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [season, minRuns, page])

  function setQuery(
    next: Record<string, string | number | null>,
    replace: boolean,
  ) {
    const copy = new URLSearchParams(params)

    for (const [key, value] of Object.entries(next)) {
      if (value === null || value === '') copy.delete(key)
      else copy.set(key, String(value))
    }

    setParams(copy, { replace })
  }

  // Filters replace the history entry; the page number is never valid
  // across a filter change, so it is always dropped.
  const filter = (next: Record<string, string | number | null>) =>
    setQuery({ ...next, page: null }, true)

  // Paging is real navigation, so Back should undo it.
  const goToPage = (next: number) =>
    setQuery({ page: next > 1 ? next : null }, false)

  const total = response?.total ?? 0
  const totalPages = response?.totalPages ?? 0
  const rows = response?.data ?? []
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">Partnerships</h1>
          <p className="mt-1 text-sm text-slate-400">
            {season ? `${season} season` : 'All seasons, 2008 – 2026'} ·{' '}
            {minRuns}+ runs
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Season
          <select
            value={season ?? ''}
            onChange={(event) => filter({ season: event.target.value || null })}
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

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs uppercase tracking-wider text-slate-500">
          Minimum runs
        </span>
        {MIN_RUN_OPTIONS.map((value) => (
          <button
            key={value}
            onClick={() => filter({ minRuns: value })}
            className={`${PILL_BASE} ${minRuns === value ? PILL_ACTIVE : PILL_IDLE}`}
          >
            {value}+
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-slate-400">Loading partnerships…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!loading && !error && rows.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          {total === 0 ? (
            <>
              No partnership reached {minRuns} runs
              {season ? ` in ${season}` : ''}. Try a lower minimum or all seasons.
            </>
          ) : (
            <>
              Page {page} is past the end — there {totalPages === 1 ? 'is' : 'are'}{' '}
              {totalPages} {totalPages === 1 ? 'page' : 'pages'}.{' '}
              <button
                onClick={() => goToPage(1)}
                className="text-emerald-400 hover:underline"
              >
                Go to page 1
              </button>
            </>
          )}
        </div>
      )}

      {!loading && !error && rows.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Partnership</th>
                  <th className={HEAD}>Runs</th>
                  <th className={HEAD}>Balls</th>
                  <th className={HEAD}>RR</th>
                  <th className={HEAD}>Wkt</th>
                  <th className={HEAD}>Ended</th>
                  <th className="px-4 py-3 text-left font-semibold">Team</th>
                  <th className={HEAD}>Season</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((row) => (
                  <tr
                    key={`${row.matchId}-${row.inning}-${row.wicketNo}`}
                    className="hover:bg-slate-900/60"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      <Link to={`/players/${row.batters[0].id}`} className={LINK}>
                        {row.batters[0].name}
                      </Link>
                      <span className="text-slate-500"> & </span>
                      <Link to={`/players/${row.batters[1].id}`} className={LINK}>
                        {row.batters[1].name}
                      </Link>
                    </td>
                    <td className={CELL}>{fmtInt(row.runs)}</td>
                    <td className={CELL}>{fmtInt(row.balls)}</td>
                    <td className={CELL}>{fmt(row.runRate)}</td>
                    <td className={CELL}>{row.wicketNo}</td>
                    <td className={CELL}>
                      <span
                        className={
                          row.endedByWicket ? 'text-slate-400' : 'text-emerald-400'
                        }
                      >
                        {row.endedByWicket ? 'wicket' : 'unbeaten'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                      {row.team} <span className="text-slate-500">v</span>{' '}
                      {row.opponent}
                    </td>
                    <td className={CELL}>{row.season}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Showing {fmtInt(from)}–{fmtInt(to)} of {fmtInt(total)}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button className={BTN} disabled={page <= 1} onClick={() => goToPage(1)}>
                First
              </button>
              <button
                className={BTN}
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Prev
              </button>
              <span className="px-2 py-1.5 text-sm text-slate-400">
                Page {page} of {totalPages || 1}
              </span>
              <button
                className={BTN}
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
              <button
                className={BTN}
                disabled={page >= totalPages}
                onClick={() => goToPage(totalPages)}
              >
                Last
              </button>
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-slate-500">
        Stands are rebuilt from ball-by-ball data, not stored. Runs include extras
        conceded while the pair were together, so a stand can exceed the two
        batters' combined runs. “Wkt” counts every wicket in the innings,
        including retired out. 45 stands where a third batter faced a ball
        (retired hurt without the departing batter recorded) are excluded — eight
        of them passed 50, none reached 100.
      </p>
    </div>
  )
}