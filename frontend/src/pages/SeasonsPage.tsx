import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSeasons } from '../api/seasons'
import TeamCrest from '../components/TeamCrest'
import type { SeasonFinalSummary } from '../api/types'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function formatDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

function marginLabel(season: SeasonFinalSummary) {
  if (season.marginType === 'runs') {
    return `${season.margin} ${season.margin === 1 ? 'run' : 'runs'}`
  }
  return `${season.margin} ${season.margin === 1 ? 'wkt' : 'wkts'}`
}

export default function SeasonsPage() {
  const [seasons, setSeasons] = useState<SeasonFinalSummary[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    getSeasons()
      .then((response) => {
        if (active)
          setSeasons(response.data as unknown as SeasonFinalSummary[])
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load seasons',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const titleCounts = useMemo(() => {
    const counts = new Map<
      number,
      { id: number; shortName: string; titles: number }
    >()

    for (const season of seasons ?? []) {
      const current = counts.get(season.champion.id)
      if (current) current.titles += 1
      else
        counts.set(season.champion.id, {
          id: season.champion.id,
          shortName: season.champion.shortName,
          titles: 1,
        })
    }

    return [...counts.values()].sort(
      (a, b) => b.titles - a.titles || a.shortName.localeCompare(b.shortName),
    )
  }, [seasons])

  return (
    <div className="space-y-8">
      <header>
        <Link
          to="/explore"
          className="text-[10px] uppercase tracking-[0.14em] text-mute transition-colors hover:text-accent"
        >
          ← Explore
        </Link>
        <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight text-chalk">
          Seasons
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-dim">
          Every final since 2008: who lifted the trophy, who they beat, and by
          how much.
        </p>
      </header>

      {loading && <p className="text-sm text-mute">Loading seasons…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!loading && !error && seasons && (
        <>
          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
              Titles by team
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {titleCounts.map((team) => (
                <li key={team.id}>
                  <Link
                    to={`/teams/${team.id}`}
                    className="flex items-center gap-2 rounded-lg border border-line bg-ink-950 px-2.5 py-1.5 transition-colors hover:bg-ink-900"
                  >
                    <TeamCrest team={team.shortName} size={18} />
                    <span className="font-display text-[12px] font-semibold text-chalk">
                      {team.shortName}
                    </span>
                    <span className="font-display text-[13px] font-semibold text-accent tabular-nums">
                      {team.titles}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-ink-950">
            {seasons.map((season) => (
              <li
                key={season.season}
                className="flex items-center gap-3 px-4 py-3"
              >
                <span className="w-11 shrink-0 font-display text-[15px] font-semibold text-dim tabular-nums">
                  {season.season}
                </span>

                <TeamCrest team={season.champion.shortName} size={22} />

                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-chalk">
                    <Link
                      to={`/teams/${season.champion.id}`}
                      title={season.champion.name}
                      className="font-medium hover:text-accent"
                    >
                      {season.champion.shortName}
                    </Link>
                    <span className="text-mute"> beat </span>
                    <Link
                      to={`/teams/${season.runnerUp.id}`}
                      title={season.runnerUp.name}
                      className="hover:text-accent"
                    >
                      {season.runnerUp.shortName}
                    </Link>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-mute">
                    {formatDate(season.finalDate)} · {season.venue}
                  </span>
                </span>

                <span className="shrink-0 text-right font-display text-[14px] font-semibold text-chalk tabular-nums">
                  {marginLabel(season)}
                </span>
              </li>
            ))}
          </ol>

          <p className="text-xs text-mute">
            Champions, runners-up and margins are taken from the final match of
            each season in the IPL 2008-2026 archive.
          </p>
        </>
      )}
    </div>
  )
}