import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBattersFaced, getBowlersFaced } from '../api/matchups'
import { fmt, fmtInt, fmtOrDash } from '../lib/format'
import type { BatterVsBowlerRow, BowlerVsBatterRow } from '../api/types'

type Tab = 'bowlers' | 'batters'

type Props = {
  playerId: number
  canBat: boolean
  canBowl: boolean
  season?: number | null
}

const MIN_BALLS_OPTIONS = [1, 5, 10, 25, 50]
const LIMIT = 25

const PILL_BASE = 'rounded-lg border px-3 py-1.5 text-sm transition-colors'
const PILL_ACTIVE = 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
const PILL_IDLE =
  'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'

const CELL = 'px-4 py-3 text-right tabular-nums text-slate-300'
const HEAD = 'px-4 py-3 text-right font-semibold'
const LINK = 'hover:text-emerald-400 hover:underline'

function typeLabel(value: string) {
  return value === 'UNKNOWN' ? '—' : value
}

export default function MatchupsSection({ playerId, canBat, canBowl, season=null }: Props) {
  const [tab, setTab] = useState<Tab>(canBat ? 'bowlers' : 'batters')
  const [minBalls, setMinBalls] = useState(10)

  const [bowlers, setBowlers] = useState<BatterVsBowlerRow[]>([])
  const [batters, setBatters] = useState<BowlerVsBatterRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

    // Changing season can remove one side of the matchup; keep the tab valid.
  useEffect(() => {
    if (tab === 'bowlers' && !canBat && canBowl) setTab('batters')
    if (tab === 'batters' && !canBowl && canBat) setTab('bowlers')
  }, [tab, canBat, canBowl])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    const load =
      tab === 'bowlers'
        ? getBowlersFaced(playerId, { minBalls, limit: LIMIT,season }).then((response) => {
            if (active) setBowlers(response.data)
          })
        : getBattersFaced(playerId, { minBalls, limit: LIMIT ,season}).then((response) => {
            if (active) setBatters(response.data)
          })

    load
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load matchups')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [playerId, tab, minBalls])

  const rows = tab === 'bowlers' ? bowlers : batters

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Matchups
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {tab === 'bowlers' ? 'Bowlers faced as a batter' : 'Batters bowled to'}
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-400">
          Min balls
          <select
            value={minBalls}
            onChange={(event) => setMinBalls(Number(event.target.value))}
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-100"
          >
            {MIN_BALLS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {canBat && (
          <button
            onClick={() => setTab('bowlers')}
            className={`${PILL_BASE} ${tab === 'bowlers' ? PILL_ACTIVE : PILL_IDLE}`}
          >
            Bowlers faced
          </button>
        )}
        {canBowl && (
          <button
            onClick={() => setTab('batters')}
            className={`${PILL_BASE} ${tab === 'batters' ? PILL_ACTIVE : PILL_IDLE}`}
          >
            Batters bowled to
          </button>
        )}
      </div>

      {loading && <p className="mt-4 text-sm text-slate-400">Loading matchups…</p>}
      {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}

      {!loading && !error && rows.length === 0 && (
        <p className="mt-4 rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          Nobody has faced this player for {minBalls}+ balls. Try a lower minimum.
        </p>
      )}

      {!loading && !error && tab === 'bowlers' && bowlers.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Bowler</th>
                <th className={HEAD}>Type</th>
                <th className={HEAD}>Balls</th>
                <th className={HEAD}>Runs</th>
                <th className={HEAD}>Outs</th>
                <th className={HEAD}>SR</th>
                <th className={HEAD}>Avg</th>
                <th className={HEAD}>4s</th>
                <th className={HEAD}>6s</th>
                <th className={HEAD}>H2H</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {bowlers.map((row) => (
                <tr key={row.bowlerId} className="hover:bg-slate-900/60">
                  <td className="px-4 py-3 font-medium">
                    <Link to={`/players/${row.bowlerId}`} className={LINK}>
                      {row.bowler}
                    </Link>
                  </td>
                  <td className={CELL}>{typeLabel(row.bowlingType)}</td>
                  <td className={CELL}>{fmtInt(row.balls)}</td>
                  <td className={CELL}>{fmtInt(row.runs)}</td>
                  <td className={CELL}>{fmtInt(row.outs)}</td>
                  <td className={CELL}>{fmt(row.sr)}</td>
                  <td className={CELL}>{fmtOrDash(row.avg)}</td>
                  <td className={CELL}>{fmtInt(row.fours)}</td>
                  <td className={CELL}>{fmtInt(row.sixes)}</td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <Link
                      to={`/head-to-head/${playerId}/${row.bowlerId}`}
                      className="text-emerald-400 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && tab === 'batters' && batters.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Batter</th>
                <th className={HEAD}>Balls</th>
                <th className={HEAD}>Runs</th>
                <th className={HEAD}>Wkts</th>
                <th className={HEAD}>Econ</th>
                <th className={HEAD}>Avg</th>
                <th className={HEAD}>Dot%</th>
                <th className={HEAD}>H2H</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {batters.map((row) => (
                <tr key={row.batterId} className="hover:bg-slate-900/60">
                  <td className="px-4 py-3 font-medium">
                    <Link to={`/players/${row.batterId}`} className={LINK}>
                      {row.batter}
                    </Link>
                  </td>
                  <td className={CELL}>{fmtInt(row.balls)}</td>
                  <td className={CELL}>{fmtInt(row.runs)}</td>
                  <td className={CELL}>{fmtInt(row.wickets)}</td>
                  <td className={CELL}>{fmt(row.economy)}</td>
                  <td className={CELL}>{fmtOrDash(row.average)}</td>
                  <td className={CELL}>{fmt(row.dotPct)}</td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <Link
                      to={`/head-to-head/${row.batterId}/${playerId}`}
                      className="text-emerald-400 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}