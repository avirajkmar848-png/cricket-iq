import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getSimilarBatters, getSimilarBowlers } from '../api/similar'
import { fmt, fmtInt } from '../lib/format'
import type {
  BattingStats,
  BowlingStats,
  SimilarResponse,
  SimilarRow,
} from '../api/types'

type Props = {
  playerId: number
  canBat: boolean
  canBowl: boolean
  season?: number | null
}

// One season rarely reaches 500 balls, so the bar drops in season view.
const CAREER_MIN_BALLS = 500
const SEASON_MIN_BALLS = 100
const LIMIT = 5

type BlockProps<Stats> = {
  title: string
  cohort: number
  rows: SimilarRow<Stats>[]
  empty: string
  line: (row: SimilarRow<Stats>) => string
}

function SimilarBlock<Stats>({ title, cohort, rows, empty, line }: BlockProps<Stats>) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-300">{title}</h3>
        <span className="text-xs text-slate-500">{cohort} players</span>
      </div>

      {rows.length === 0 ? (
        <p className="mt-2 rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
          {empty}
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3"
            >
              <div className="min-w-0">
                <Link
                  to={`/players/${row.id}`}
                  className="font-medium hover:text-emerald-400 hover:underline"
                >
                  {row.name}
                </Link>
                <p className="mt-0.5 truncate text-xs text-slate-400">{line(row)}</p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {row.traits.join(' · ')}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-300">
                {row.score}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function SimilarPlayers({
  playerId,
  canBat,
  canBowl,
  season = null,
}: Props) {
  const minBalls = season ? SEASON_MIN_BALLS : CAREER_MIN_BALLS

  const [batting, setBatting] = useState<SimilarResponse<BattingStats> | null>(null)
  const [bowling, setBowling] = useState<SimilarResponse<BowlingStats> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    // A 404 here means "not enough balls to compare". That is a legitimate
    // answer on a thin season, not a failure worth showing in red.
    const ignoreMissing = (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 404) return
      if (active) {
        setError(
          cause instanceof Error ? cause.message : 'Failed to load similar players',
        )
      }
    }

    const tasks: Promise<void>[] = []

    if (canBat) {
      tasks.push(
        getSimilarBatters(playerId, { season, minBalls, limit: LIMIT })
          .then((response) => {
            if (active) setBatting(response)
          })
          .catch(ignoreMissing),
      )
    }

    if (canBowl) {
      tasks.push(
        getSimilarBowlers(playerId, { season, minBalls, limit: LIMIT })
          .then((response) => {
            if (active) setBowling(response)
          })
          .catch(ignoreMissing),
      )
    }

    if (tasks.length > 0) {
      Promise.all(tasks).finally(() => {
        if (active) setLoading(false)
      })
    } else {
      setLoading(false)
    }

    return () => {
      active = false
    }
  }, [playerId, canBat, canBowl, season, minBalls])

  if (!canBat && !canBowl) return null
  if (loading) return <p className="text-sm text-slate-400">Loading similar players…</p>
  if (error) return <p className="text-sm text-rose-400">{error}</p>

  const empty = `No comparable player with ${minBalls}+ balls${season ? ` in ${season}` : ''}.`

  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Similar players
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        Closest match on strike rate, average, boundary scoring, dot balls and phase usage.
      </p>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {canBat && (
          <SimilarBlock
            title="As a batter"
            cohort={batting?.cohort ?? 0}
            rows={batting?.data ?? []}
            empty={empty}
            line={(row) =>
              `${fmtInt(row.stats.balls)} balls · SR ${fmt(row.stats.sr)} · Avg ${fmt(row.stats.avg)}`
            }
          />
        )}

        {canBowl && (
          <SimilarBlock
            title="As a bowler"
            cohort={bowling?.cohort ?? 0}
            rows={bowling?.data ?? []}
            empty={empty}
            line={(row) =>
              `${fmtInt(row.stats.balls)} balls · Econ ${fmt(row.stats.economy)} · ${fmtInt(row.stats.wickets)} wkts`
            }
          />
        )}
      </div>
    </section>
  )
}