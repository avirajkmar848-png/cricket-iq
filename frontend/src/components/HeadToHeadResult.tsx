import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getHeadToHead } from '../api/matchups'
import StatCard from './StatCard'
import { fmt, fmtInt, fmtOrDash } from '../lib/format'
import type { HeadToHeadResponse } from '../api/types'

type Props = {
  batterId: number
  bowlerId: number
}

export default function HeadToHeadResult({ batterId, bowlerId }: Props) {
  const [response, setResponse] = useState<HeadToHeadResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const valid =
      Number.isInteger(batterId) &&
      batterId > 0 &&
      Number.isInteger(bowlerId) &&
      bowlerId > 0

    if (!valid) {
      setError('Invalid player ids')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    getHeadToHead(batterId, bowlerId)
      .then((result) => {
        if (active) setResponse(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load head-to-head',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [batterId, bowlerId])

  if (loading) return <p className="text-sm text-slate-400">Loading head-to-head…</p>
  if (error) return <p className="text-sm text-rose-400">{error}</p>
  if (!response) return null

  const { batter, bowler, data } = response
  const neverFaced = data.balls === 0 && data.runs === 0 && data.outs === 0

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-baseline gap-2">
        <Link
          to={`/players/${batter.id}`}
          className="text-lg font-semibold hover:text-emerald-400 hover:underline"
        >
          {batter.name}
        </Link>
        <span className="text-slate-500">vs</span>
        <Link
          to={`/players/${bowler.id}`}
          className="text-lg font-semibold hover:text-emerald-400 hover:underline"
        >
          {bowler.name}
        </Link>
        <span className="ml-auto text-xs text-slate-500">All seasons</span>
      </div>

      {neverFaced ? (
        <p className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          These two have never faced each other in this dataset.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            <StatCard label="Balls" value={fmtInt(data.balls)} />
            <StatCard label="Runs" value={fmtInt(data.runs)} />
            <StatCard label="Outs" value={fmtInt(data.outs)} />
            <StatCard label="SR" value={fmt(data.sr)} />
            <StatCard label="Average" value={fmtOrDash(data.avg)} />
            <StatCard label="Fours" value={fmtInt(data.fours)} />
            <StatCard label="Sixes" value={fmtInt(data.sixes)} />
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Dismissals
            </h2>

            {data.dismissals.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                {bowler.name} has never dismissed {batter.name}.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {data.dismissals.map((dismissal) => (
                  <span
                    key={dismissal.kind}
                    className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm"
                  >
                    <span className="font-semibold">{dismissal.count}×</span>
                    <span className="ml-2 text-slate-400">
                      {dismissal.kind[0].toUpperCase() + dismissal.kind.slice(1)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500">
            Run outs and retirements are excluded — only wickets credited to the bowler count.
          </p>
        </>
      )}
    </section>
  )
}