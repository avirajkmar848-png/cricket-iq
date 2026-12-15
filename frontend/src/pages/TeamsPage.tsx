import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTeams } from '../api/teams'
import TeamCrest from '../components/TeamCrest'
import { fmtInt } from '../lib/format'
import type { TeamOverviewRow } from '../api/types'

export default function TeamsPage() {
  const [rows, setRows] = useState<TeamOverviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    getTeams()
      .then((response) => {
        if (active) setRows(response.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load teams')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">
          Teams
        </h1>
        <p className="mt-2 text-sm text-dim">
          Every franchise that has played in the league, with its full record.
        </p>
      </header>

      {loading && <p className="text-sm text-mute">Loading teams…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((team) => (
          <Link
            key={team.id}
            to={`/teams/${team.id}`}
            className="group flex items-center gap-4 rounded-lg border border-line bg-ink-900 p-4 transition-colors hover:border-line-strong hover:bg-ink-850"
          >
            <TeamCrest team={team.shortName} size={40} />

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[17px] font-semibold leading-tight text-chalk group-hover:text-accent">
                {team.name}
              </p>
              <p className="mt-1 text-[11px] text-mute tabular-nums">
                {fmtInt(team.matches)} matches · {fmtInt(team.wins)} wins
              </p>
            </div>

            {team.titles.length > 0 && (
              <span
                className="shrink-0 rounded-md border border-accent/30 bg-accent/10 px-2 py-1 font-display text-[12px] font-semibold text-accent tabular-nums"
                title={`Titles: ${team.titles.join(', ')}`}
              >
                {team.titles.length}★
              </span>
            )}
          </Link>
        ))}
      </div>

      <p className="text-xs text-mute">
        {rows.length} franchises. “No result” in a team's record includes tied
        matches, which the source data stores without a winner.
      </p>
    </div>
  )
}