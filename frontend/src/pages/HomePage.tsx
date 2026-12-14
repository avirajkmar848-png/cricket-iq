import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getBattingLeaderboard,
  getBowlingLeaderboard,
} from '../api/leaderboards'
import { getOverview, getSeasons } from '../api/reference'
import StatCard from '../components/StatCard'
import TopFiveCard from '../components/TopFiveCard'
import { fmtInt } from '../lib/format'
import type {
  BattingStats,
  BowlingStats,
  LeaderboardEntry,
  Overview,
  SeasonSummary,
} from '../api/types'

export default function HomePage() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [seasons, setSeasons] = useState<SeasonSummary[]>([])
  const [topRuns, setTopRuns] = useState<LeaderboardEntry<BattingStats>[]>([])
  const [topWickets, setTopWickets] = useState<LeaderboardEntry<BowlingStats>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    // All four requests go out together — no waterfall.
    Promise.all([
      getOverview(),
      getSeasons(),
      getBattingLeaderboard('runs', { limit: 5 }),
      getBowlingLeaderboard('wickets', { limit: 5 }),
    ])
      .then(([overviewResponse, seasonsResponse, runsResponse, wicketsResponse]) => {
        if (!active) return
        setOverview(overviewResponse.data)
        setSeasons(seasonsResponse.data)
        setTopRuns(runsResponse.data)
        setTopWickets(wicketsResponse.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load dashboard')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const firstSeason = overview?.firstSeason ?? 2008
  const lastSeason = overview?.lastSeason ?? 2026

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">
          IPL {firstSeason} – {lastSeason}
        </h1>
        <p className="mt-2 text-slate-400">
          {overview
            ? `Ball-by-ball data across ${fmtInt(overview.matches)} matches.`
            : 'Ball-by-ball analytics across every IPL season.'}
        </p>
      </section>

      {loading && <p className="text-sm text-slate-400">Loading dashboard…</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!loading && !error && overview && (
        <>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard label="Matches" value={fmtInt(overview.matches)} />
            <StatCard label="Deliveries" value={fmtInt(overview.deliveries)} />
            <StatCard label="Players" value={fmtInt(overview.players)} />
            <StatCard label="Seasons" value={fmtInt(overview.seasons)} />
            <StatCard label="Teams" value={fmtInt(overview.teams)} />
            <StatCard label="Venues" value={fmtInt(overview.venues)} />
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <TopFiveCard
              title="Most runs"
              rows={topRuns}
              href="/leaderboards"
              footnote="Career runs · minimum 100 balls faced"
            />
            <TopFiveCard
              title="Most wickets"
              rows={topWickets}
              href="/leaderboards"
              footnote="Career wickets · minimum 300 balls bowled"
            />
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Seasons
              </h2>
              <Link
                to="/leaderboards"
                className="text-xs text-emerald-400 hover:underline"
              >
                Filter leaderboards by season →
              </Link>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {seasons.map((season) => (
                <span
                  key={season.season}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm"
                >
                  <span className="font-semibold">{season.season}</span>
                  <span className="ml-2 text-slate-500">
                    {season.matches} matches
                  </span>
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}