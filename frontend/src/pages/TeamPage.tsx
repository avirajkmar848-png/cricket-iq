import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getTeamProfile } from '../api/teams'
import PlayerAvatar from '../components/PlayerAvatar'
import TeamCrest from '../components/TeamCrest'
import { fmt, fmtInt } from '../lib/format'
import type { TeamProfile } from '../api/types'

const HEAD =
  'px-3 py-2 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-mute'
const HEAD_LEFT =
  'px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-mute'
const CELL = 'px-3 py-2 text-right text-[12px] text-dim tabular-nums'

export default function TeamPage() {
  const { id } = useParams()
  const teamId = Number(id)

  const [data, setData] = useState<TeamProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [leaderCount, setLeaderCount] = useState(5)
  useEffect(() => {
    if (!Number.isInteger(teamId) || teamId <= 0) {
      setError('Invalid team id')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    getTeamProfile(teamId)
      .then((response) => {
        if (active) setData(response.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load team')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [teamId])

  if (loading) return <p className="text-sm text-mute">Loading team…</p>
  if (error) return <p className="text-sm text-rose-400">{error}</p>
  if (!data) return null

  const { record } = data

  const facts = [
    { label: 'Played', value: fmtInt(record.played) },
    { label: 'Won', value: fmtInt(record.won) },
    { label: 'Lost', value: fmtInt(record.lost) },
    { label: 'No result', value: fmtInt(record.noResult) },
    { label: 'Win %', value: `${fmt(record.winPct, 1)}%` },
  ]

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-center gap-5">
        <TeamCrest team={data.shortName} size={56} />

        <div>
          <Link
            to="/teams"
            className="text-[10px] uppercase tracking-[0.14em] text-mute transition-colors hover:text-accent"
          >
            ← Teams
          </Link>
          <h1 className="mt-1 font-display text-4xl font-semibold leading-none tracking-tight text-chalk">
            {data.name}
          </h1>
          <p className="mt-2 text-[13px] text-dim tabular-nums">
            {data.shortName} · {data.firstSeason}–{data.lastSeason}
            {data.titles.length > 0 &&
              ` · ${data.titles.length} title${data.titles.length > 1 ? 's' : ''}`}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
        {facts.map((fact) => (
          <div key={fact.label} className="bg-ink-950 px-4 py-3.5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-mute">
              {fact.label}
            </p>
            <p className="mt-1 font-display text-[24px] font-semibold leading-none text-chalk tabular-nums">
              {fact.value}
            </p>
          </div>
        ))}
      </section>

      {data.titles.length > 0 && (
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            Titles
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.titles.map((season) => (
              <span
                key={season}
                className="rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1 font-display text-[13px] font-semibold text-accent tabular-nums"
              >
                {season}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          Season by season
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="bg-ink-900">
              <tr>
                <th className={HEAD_LEFT}>Season</th>
                <th className={HEAD}>Played</th>
                <th className={HEAD}>Won</th>
                <th className={HEAD}>Lost</th>
                <th className={HEAD}>NR</th>
                <th className={HEAD}>Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.seasons.map((row) => (
                <tr key={row.season} className="hover:bg-ink-900/60">
                  <td className="px-3 py-2 text-[12px] text-chalk tabular-nums">
                    {row.season}
                  </td>
                  <td className={CELL}>{fmtInt(row.played)}</td>
                  <td className={CELL}>{fmtInt(row.won)}</td>
                  <td className={CELL}>{fmtInt(row.lost)}</td>
                  <td className={CELL}>{fmtInt(row.noResult)}</td>
                  <td className={CELL}>{fmt(row.winPct, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          Head to head
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="bg-ink-900">
              <tr>
                <th className={HEAD_LEFT}>Opponent</th>
                <th className={HEAD}>Played</th>
                <th className={HEAD}>Won</th>
                <th className={HEAD}>Lost</th>
                <th className={HEAD}>NR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.headToHead.map((row) => (
                <tr key={row.id} className="hover:bg-ink-900/60">
                  <td className="px-3 py-2">
                    <Link
                      to={`/teams/${row.id}`}
                      className="flex items-center gap-2.5 text-[12px] text-chalk hover:text-accent"
                    >
                      <TeamCrest team={row.shortName} size={20} />
                      <span className="truncate">{row.name}</span>
                    </Link>
                  </td>
                  <td className={CELL}>{fmtInt(row.played)}</td>
                  <td className={CELL}>{fmtInt(row.won)}</td>
                  <td className={CELL}>{fmtInt(row.lost)}</td>
                  <td className={CELL}>{fmtInt(row.noResult)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

            <section className="grid items-start gap-4 md:grid-cols-2">
        <div className="col-span-full flex items-center justify-between gap-3">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            Leaders
          </h2>

          <div className="flex items-center gap-1">
            {[5, 10, 25,30].map((count) => (
              <button
                key={count}
                onClick={() => setLeaderCount(count)}
                className={`rounded-md border px-2 py-1 text-[11px] tabular-nums transition-colors ${
                  leaderCount === count
                    ? 'border-accent/50 bg-accent/10 text-accent'
                    : 'border-line text-mute hover:text-chalk'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-line bg-ink-900">
          <h2 className="border-b border-line px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            Most runs
          </h2>
          <ol className="divide-y divide-line">
                        {data.battingLeaders.slice(0, leaderCount).map((row, index) => (
              <li key={row.id}>
                <Link
                  to={`/players/${row.id}`}
                  className="group flex items-center gap-3 px-4 py-2.5"
                >
                  <span className="w-4 shrink-0 font-display text-[13px] font-semibold text-mute tabular-nums group-hover:text-accent">
                    {index + 1}
                  </span>
                  <PlayerAvatar name={row.name} size={26} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-chalk">
                    {row.name}
                  </span>
                  <span className="font-display text-[15px] font-semibold text-dim tabular-nums group-hover:text-chalk">
                    {fmtInt(row.runs)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-lg border border-line bg-ink-900">
          <h2 className="border-b border-line px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            Most wickets
          </h2>
          <ol className="divide-y divide-line">
                        {data.bowlingLeaders.slice(0, leaderCount).map((row, index) => (
              <li key={row.id}>
                <Link
                  to={`/players/${row.id}`}
                  className="group flex items-center gap-3 px-4 py-2.5"
                >
                  <span className="w-4 shrink-0 font-display text-[13px] font-semibold text-mute tabular-nums group-hover:text-accent">
                    {index + 1}
                  </span>
                  <PlayerAvatar name={row.name} size={26} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-chalk">
                    {row.name}
                  </span>
                  <span className="font-display text-[15px] font-semibold text-dim tabular-nums group-hover:text-chalk">
                    {fmtInt(row.wickets)}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          Busiest venues
        </h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
          {data.venues.map((venue) => (
            <li
              key={venue.name}
              className="flex items-center justify-between gap-3 px-4 py-2.5"
            >
              <span className="text-[12px] text-dim">{venue.name}</span>
              <span className="font-display text-[13px] font-semibold text-chalk tabular-nums">
                {fmtInt(venue.matches)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}