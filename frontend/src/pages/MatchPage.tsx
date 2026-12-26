import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getMatch } from '../api/matches'
import TeamCrest from '../components/TeamCrest'
import type { MatchDetail } from '../api/types'
import ManhattanChart from '../components/ManhattanChart'
import BallTimeline from '../components/BallTimeline'
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function formatDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** 108 legal balls -> "18", 61 -> "10.1". */
function oversText(balls: number) {
  const overs = Math.floor(balls / 6)
  const rem = balls % 6
  return rem === 0 ? `${overs}` : `${overs}.${rem}`
}

const BACK =
  'text-[10px] uppercase tracking-[0.14em] text-mute transition-colors hover:text-accent'

export default function MatchPage() {
  const { id } = useParams()
  const matchId = Number(id)

  const [match, setMatch] = useState<MatchDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!Number.isInteger(matchId) || matchId <= 0) {
      setMatch(null)
      setNotFound(true)
      setError(null)
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setNotFound(false)
    setError(null)

    getMatch(matchId)
      .then((response) => {
        if (active) setMatch(response.data)
      })
      .catch((cause: unknown) => {
        if (!active) return
        if (cause instanceof ApiError && cause.status === 404) {
          setNotFound(true)
        } else {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load match',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [matchId])

  if (loading) {
    return <p className="text-sm text-mute">Loading match…</p>
  }

  if (notFound) {
    return (
      <div className="space-y-4">
        <Link to="/matches" className={BACK}>
          ← Matches
        </Link>
        <div className="rounded-lg border border-line bg-ink-900 p-6 text-sm text-dim">
          Match not found.{' '}
          <Link to="/matches" className="text-accent hover:underline">
            Back to all matches
          </Link>
        </div>
      </div>
    )
  }

  if (error || !match) {
    return (
      <div className="space-y-4">
        <Link to="/matches" className={BACK}>
          ← Matches
        </Link>
        <p className="text-sm text-rose-400">{error ?? 'Failed to load match'}</p>
      </div>
    )
  }

  const teamRows = [match.team1, match.team2].map((team) => ({
    team,
    main:
      match.innings.find(
        (inning) => !inning.isSuperOver && inning.team.id === team.id,
      ) ?? null,
    superOvers: match.innings.filter(
      (inning) => inning.isSuperOver && inning.team.id === team.id,
    ),
    isWinner: match.winner?.id === team.id,
  }))

  const tossText = match.toss
    ? match.toss.decision === 'bat' || match.toss.decision === 'field'
      ? `${match.toss.winner.shortName} won the toss and chose to ${match.toss.decision}`
      : `${match.toss.winner.shortName} won the toss`
    : null

  return (
    <div className="space-y-8">
      <div>
        <Link to="/matches" className={BACK}>
          ← Matches
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">
            {match.team1.shortName} <span className="text-mute">v</span>{' '}
            {match.team2.shortName}
          </h1>
          <span className="text-[11px] uppercase tracking-[0.14em] text-mute tabular-nums">
            Match {match.id}
          </span>
        </div>

        <p className="mt-2 text-sm text-dim">
          {formatDate(match.date)} · {match.season} season · {match.venue.name}
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-ink-900">
        <div className="divide-y divide-line">
          {teamRows.map(({ team, main, superOvers, isWinner }) => (
            <div
              key={team.id}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <Link
                to={`/teams/${team.id}`}
                className="group flex min-w-0 items-center gap-3.5"
              >
                <TeamCrest team={team.shortName} size={44} />
                <div className="min-w-0">
                  <p className="font-display text-[18px] font-semibold leading-tight text-chalk transition-colors group-hover:text-accent">
                    {team.name}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-mute">
                    {team.shortName}
                    {isWinner && (
                      <span className="rounded border border-accent/30 bg-accent/10 px-1.5 py-px text-[9px] font-semibold tracking-[0.12em] text-accent">
                        Winner
                      </span>
                    )}
                  </p>
                </div>
              </Link>

              <div className="shrink-0 text-right">
                {main ? (
                  <>
                    <p className="font-display text-[26px] font-semibold leading-none tabular-nums text-chalk">
                      {main.runs}/{main.wickets}
                    </p>
                    <p className="mt-1.5 text-[11px] tabular-nums text-mute">
                      {oversText(main.legalBalls)} ov
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-[26px] font-semibold leading-none text-mute">
                      —
                    </p>
                    <p className="mt-1.5 text-[11px] text-mute">No innings</p>
                  </>
                )}

                {superOvers.length > 0 && (
                  <p className="mt-1.5 text-[11px] tabular-nums text-accent">
                    {superOvers
                      .map(
                        (inning) =>
                          `${inning.label} ${inning.runs}/${inning.wickets}`,
                      )
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-line bg-ink-950/60 px-5 py-4">
          <p className="text-sm font-medium text-chalk">{match.result}</p>
          {tossText && <p className="mt-1 text-xs text-mute">Toss: {tossText}</p>}
        </div>
      </section>
      <ManhattanChart innings={match.innings} />
      <BallTimeline innings={match.innings} />    </div>
  )
}