import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listMatches } from '../api/matches'
import { getTeams } from '../api/teams'
import TeamCrest from '../components/TeamCrest'
import { fmtInt } from '../lib/format'
import { useSeasons } from '../lib/useSeasons'
import type { MatchListResponse, TeamOverviewRow } from '../api/types'

const PAGE_SIZE = 25

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function formatDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

const BTN =
  'rounded-lg border border-line bg-ink-900 px-3 py-1.5 text-sm text-dim transition-colors hover:border-line-strong hover:text-chalk disabled:cursor-not-allowed disabled:opacity-40'

const SELECT =
  'rounded-lg border border-line bg-ink-900 px-3 py-2 text-sm text-chalk focus:border-accent focus:outline-none'

export default function MatchesPage() {
  const [params, setParams] = useSearchParams()
  const seasons = useSeasons()
  const [teams, setTeams] = useState<TeamOverviewRow[]>([])

  const rawSeason = Number(params.get('season'))
  const season =
    Number.isInteger(rawSeason) && rawSeason >= 2008 && rawSeason <= 2026
      ? rawSeason
      : null

  const rawTeamId = Number(params.get('teamId'))
  const teamId =
    Number.isInteger(rawTeamId) && rawTeamId > 0 ? rawTeamId : null

  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  const [response, setResponse] = useState<MatchListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    getTeams()
      .then((result) => {
        if (active) setTeams(result.data)
      })
      .catch(() => {
        if (active) setTeams([])
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    listMatches({ season, teamId, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (active) setResponse(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load matches',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [season, teamId, page])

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
  const selectedTeam = teams.find((team) => team.id === teamId) ?? null
  const hasFilters = season !== null || teamId !== null

  const subtitle = response
    ? [
        `${fmtInt(total)} ${total === 1 ? 'match' : 'matches'}`,
        selectedTeam ? selectedTeam.name : null,
        season ? `${season} season` : 'All seasons, 2008 – 2026',
        'newest first',
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Loading…'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">
            Matches
          </h1>
          <p className="mt-1 text-sm text-dim">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-dim">
            Season
            <select
              value={season ?? ''}
              onChange={(event) =>
                filter({ season: event.target.value || null })
              }
              className={SELECT}
            >
              <option value="">All seasons</option>
              {seasons.map((item) => (
                <option key={item.season} value={item.season}>
                  {item.season} ({item.matches} matches)
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm text-dim">
            Team
            <select
              value={teamId ?? ''}
              onChange={(event) =>
                filter({ teamId: event.target.value || null })
              }
              className={SELECT}
            >
              <option value="">All teams</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>

          {hasFilters && (
            <button
              onClick={() => filter({ season: null, teamId: null })}
              className={BTN}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!error && loading && (
        <p className="text-sm text-mute">Loading matches…</p>
      )}

      {!error && !loading && rows.length === 0 && (
        <div className="rounded-lg border border-line bg-ink-900 p-6 text-sm text-dim">
          {total === 0 ? (
            <>
              No matches found
              {season ? ` in ${season}` : ''}
              {selectedTeam ? ` involving ${selectedTeam.name}` : ''}.{' '}
              {hasFilters && (
                <button
                  onClick={() => filter({ season: null, teamId: null })}
                  className="text-accent hover:underline"
                >
                  Clear filters
                </button>
              )}
            </>
          ) : (
            <>
              Page {page} is past the end — there{' '}
              {totalPages === 1 ? 'is' : 'are'} {totalPages}{' '}
              {totalPages === 1 ? 'page' : 'pages'}.{' '}
              <button
                onClick={() => goToPage(1)}
                className="text-accent hover:underline"
              >
                Go to page 1
              </button>
            </>
          )}
        </div>
      )}

      {!error && !loading && rows.length > 0 && (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-ink-900/40">
            {rows.map((match) => (
              <li key={match.id}>
                <Link
                  to={`/matches/${match.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors hover:bg-ink-900 lg:grid-cols-[6.5rem_11rem_minmax(0,1fr)_minmax(0,13rem)]"
                >
                  <span className="flex items-center gap-2">
                    <TeamCrest team={match.team1.shortName} size={22} />
                    <span className="font-medium text-chalk">
                      {match.team1.shortName}
                    </span>
                    <span className="px-0.5 text-[11px] text-mute">v</span>
                    <TeamCrest team={match.team2.shortName} size={22} />
                    <span className="font-medium text-chalk">
                      {match.team2.shortName}
                    </span>
                  </span>

                  <span className="text-right text-xs tabular-nums text-mute lg:order-first lg:text-left">
                    {formatDate(match.date)}
                  </span>

                  <span className="col-span-2 text-slate-300 lg:col-span-1">
                    {match.result}
                  </span>

                  <span
                    title={match.venue}
                    className="col-span-2 truncate text-xs text-mute lg:col-span-1 lg:text-right"
                  >
                    {match.venue || '—'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-mute">
              Showing {fmtInt(from)}–{fmtInt(to)} of {fmtInt(total)}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                className={BTN}
                disabled={page <= 1}
                onClick={() => goToPage(1)}
              >
                First
              </button>
              <button
                className={BTN}
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                Prev
              </button>
              <span className="px-2 py-1.5 text-sm text-dim">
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

      <p className="text-xs text-mute">
        Tied matches are decided by a Super Over; the result names the winner of
        the final Super Over. Abandoned matches are listed as “No result”.
      </p>
    </div>
  )
}