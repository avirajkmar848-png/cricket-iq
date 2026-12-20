import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOverview } from '../api/reference'
import { fmtInt } from '../lib/format'
import type { Overview } from '../api/types'

const SECTIONS = [
  {
    to: '/players',
    title: 'Player Analytics',
    body: 'Go beyond runs and wickets. Explore batting and bowling performances, player matchups, scoring patterns and consistency across seasons.',
  },
  {
    to: '/teams',
    title: 'Team & Tournament Analysis',
    body: 'Compare franchises across IPL seasons. Track team performance, winning patterns, head-to-head records and historical trends.',
  },
  {
    to: '/leaderboards',
    title: 'Advanced Leaderboards',
    body: 'Discover top performers across batting, bowling and fielding. Filter statistics by season, opposition, venue and other parameters.',
  },
  {
    to: '/explore',
    title: 'Match & Ball-by-Ball Insights',
    body: 'Dive deeper into the game with comprehensive statistical breakdowns covering batting and bowling performances, partnerships, chase pressure, historical records, season summaries and team comparisons. Discover the numbers, trends and performances that shape every IPL season.',
  },
]

export default function HomePage() {
  const [overview, setOverview] = useState<Overview | null>(null)

  useEffect(() => {
    let active = true

    getOverview()
      .then((response) => {
        if (active) setOverview(response.data)
      })
      .catch(() => {
        // The archive line is decorative; the page is complete without it.
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-16">
      <section className="pt-4">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
          Indian Premier League · 2008–2026
        </p>

        <h1 className="mt-5 max-w-3xl font-display text-[52px] font-semibold leading-[0.94] tracking-tight text-chalk sm:text-6xl lg:text-7xl">
          Every ball.Every insight.
          <br />
          since 2008.
        </h1>

        <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-dim">
          Explore the Indian Premier League through data. Cricket IQ transforms ball-by-ball records into meaningful cricket insights, helping you analyse players, compare teams, uncover performance trends and understand the game beyond the scoreboard.
        </p>
      </section>

      <section className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
            Beyond the Scoreboard
          </h2>

          <p className="mt-4 text-[15px] leading-relaxed text-dim">
            Every match tells a story, but the real insights lie in every delivery. Cricket IQ captures the details behind each ball, transforming raw match data into meaningful insights on player performance, team strategies, scoring patterns and the moments that shape a game.
          </p>

          <p className="mt-5 text-[13px] text-mute">
            {overview
              ? `${fmtInt(overview.deliveries)} deliveries · ${fmtInt(overview.matches)} matches · ${fmtInt(overview.players)} players · `
              : ''}
            Source: Cricsheet (ODbL).
          </p>
        </div>

        <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line">
          {SECTIONS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group bg-ink-950 p-5 transition-colors hover:bg-ink-900"
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-display text-lg font-semibold text-chalk group-hover:text-accent">
                  {item.title}
                </p>
                <span className="text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-accent">
                  →
                </span>
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mute">
                {item.body}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px]">
        <span className="text-mute">Two players, head to head:</span>
        <Link to="/compare" className="text-dim transition-colors hover:text-accent">
          Compare →
        </Link>
        <Link to="/head-to-head" className="text-dim transition-colors hover:text-accent">
          Batter vs bowler →
        </Link>
      </section>
    </div>
  )
}