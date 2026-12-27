import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getRecords } from '../api/records'
import TeamCrest from '../components/TeamCrest'
import { fmtInt } from '../lib/format'
import type { RecordsData } from '../api/types'


type Row = {
  key: string
  primary: string
  secondary?: string
  value: string
  crest?: string
  to?: string
}

type Card = {
  title: string
  note: string
  rows: Row[]
}

const LIMIT_OPTIONS = [5, 10, 25, 50]
const DEFAULT_LIMIT = 5

function overs(balls: number) {
  
  return `${Math.floor(balls / 6)}.${balls % 6}`
}

function RecordCard({ title, note, rows }: Card) {
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-950">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          {title}
        </h2>
        <p className="mt-1 text-[11px] text-mute">{note}</p>
      </div>

      <ol className="divide-y divide-line">
        {rows.map((row, index) => {
          const content = (
            <>
              <span className="w-4 shrink-0 text-right font-display text-[12px] font-semibold text-mute tabular-nums">
                {index + 1}
              </span>

              {row.crest && <TeamCrest team={row.crest} size={20} />}

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-chalk group-hover:text-accent">
                  {row.primary}
                </span>
                                {row.secondary && (
                  <span className="mt-0.5 block truncate text-[11px] text-mute">
                    {row.secondary}
                  </span>
                )}
              </span>

              <span className="shrink-0 font-display text-[14px] font-semibold text-chalk tabular-nums">
                {row.value}
              </span>
            </>
          )

          return (
            <li key={row.key}>
              {row.to ? (
                <Link
                  to={row.to}
                  className="group flex items-center gap-2.5 px-4 py-2.5 hover:bg-ink-900"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex items-center gap-2.5 px-4 py-2.5">
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default function RecordsPage() {
  const [params, setParams] = useSearchParams()
  const rawLimit = Number(params.get('limit'))
  const limit = LIMIT_OPTIONS.includes(rawLimit) ? rawLimit : DEFAULT_LIMIT

  const [data, setData] = useState<RecordsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    getRecords(limit)
      .then((response) => {
        if (active) setData(response.data)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Failed to load records',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [limit])

  if (loading) return <p className="text-sm text-mute">Loading records...</p>
  if (error) return <p className="text-sm text-rose-400">{error}</p>
  if (!data) return null

  const cards: Card[] = [
    {
      title: 'Highest team totals',
      note: 'Biggest innings totals, all seasons',
      rows: data.highestTotals.map((row) => ({
        key: `${row.matchId}-${row.team}`,
        primary: `${row.team} v ${row.opponent}`,
        secondary: `${row.season} · ${row.venue}`,
        value: `${fmtInt(row.runs)}/${row.wickets}`,
        crest: row.team,
      })),
    },
    {
      title: 'Lowest team totals',
      note: 'All-out innings only',
      rows: data.lowestTotals.map((row) => ({
        key: `${row.matchId}-${row.team}`,
        primary: `${row.team} v ${row.opponent}`,
        secondary: `${row.season} · ${row.venue}`,
        value: `${fmtInt(row.runs)}/${row.wickets}`,
        crest: row.team,
      })),
    },
    {
      title: 'Highest individual scores',
      note: 'Best batting innings',
      rows: data.highestScores.map((row) => ({
        key: `${row.matchId}-${row.player.id}`,
        primary: row.player.name,
        secondary: `${row.season} · ${row.team} v ${row.opponent}`,
        value: `${fmtInt(row.runs)}${row.notOut ? '*' : ''} (${row.balls})`,
        crest: row.team,
        to: `/players/${row.player.id}`,
      })),
    },

        {
      title: 'Most centuries',
      note: 'Career hundreds (100+ in an innings)',
      rows: data.mostHundreds.map((row) => ({
        key: `centuries-${row.player.id}`,
        primary: row.player.name,
        secondary: `${fmtInt(row.fifties)} fifties`,
        value: fmtInt(row.centuries),
        to: `/players/${row.player.id}`,
      })),
    },
    {
      title: 'Most fifties',
      note: 'Career fifties (50-99 in an innings)',
      rows: data.mostFifties.map((row) => ({
        key: `fifties-${row.player.id}`,
        primary: row.player.name,
        secondary: `${fmtInt(row.centuries)} centuries`,
        value: fmtInt(row.fifties),
        to: `/players/${row.player.id}`,
      })),
    },

    {
      title: 'Best bowling figures',
      note: 'Wickets and runs conceded in an innings',
      rows: data.bestBowling.map((row) => ({
        key: `${row.matchId}-${row.player.id}`,
        primary: row.player.name,
        secondary: `${row.season} · ${row.team} v ${row.opponent} · ${overs(row.balls)} ov`,
        value: `${row.wickets}/${row.runs}`,
        crest: row.team,
        to: `/players/${row.player.id}`,
      })),
    },

        {
      title: 'Most five-wicket hauls',
      note: 'Innings with 5 or more wickets',
      rows: data.mostFiveWicketHauls.map((row) => ({
        key: `five-${row.player.id}`,
        primary: row.player.name,
        secondary: `${fmtInt(row.fourWicketHauls)} four-fers`,
        value: fmtInt(row.fiveWicketHauls),
        to: `/players/${row.player.id}`,
      })),
    },
    {
      title: 'Most four-wicket hauls',
      note: 'Innings with exactly 4 wickets',
      rows: data.mostFourWicketHauls.map((row) => ({
        key: `four-${row.player.id}`,
        primary: row.player.name,
        secondary: `${fmtInt(row.fiveWicketHauls)} five-fers`,
        value: fmtInt(row.fourWicketHauls),
        to: `/players/${row.player.id}`,
      })),
    },
    {
      title: 'Hat-tricks',
      note: 'Three wickets in three consecutive balls',
      rows: data.hatTricks.map((row) => ({
        key: `hat-trick-${row.player.id}`,
        primary: row.player.name,
        value: fmtInt(row.count),
        to: `/players/${row.player.id}`,
      })),
    },

    {
      title: 'Biggest wins by runs',
      note: 'Winning margin when batting first',
      rows: data.biggestWinsByRuns.map((row) => ({
        key: `${row.matchId}`,
        primary: `${row.winner} v ${row.loser}`,
        secondary: `${row.season} · ${fmtInt(row.winnerRuns)} v ${fmtInt(row.loserRuns)}`,
        value: `${row.margin} runs`,
        crest: row.winner,
      })),
    },
    {
      title: 'Biggest wins by wickets',
      note: 'Most wickets in hand; fastest first',
      rows: data.biggestWinsByWickets.map((row) => ({
        key: `${row.matchId}`,
        primary: `${row.winner} v ${row.loser}`,
        secondary: `${row.season} · won in ${overs(row.balls)} overs`,
        value: `${row.wickets} wkts`,
        crest: row.winner,
      })),
    },
  ]

  return (
    <div className="space-y-8">
            <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">
          Records
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-dim">
          The all-time numbers behind the league: biggest totals, best innings,career milestones,
          and the most one-sided wins.
                </p>
        </div>

        <label className="flex items-center gap-2 text-sm text-dim">
          Show
          <select
            value={limit}
            onChange={(event) => {
              const next = new URLSearchParams(params)
              const value = Number(event.target.value)
              if (value === DEFAULT_LIMIT) next.delete('limit')
              else next.set('limit', String(value))
              setParams(next, { replace: true })
            }}
            className="rounded-md border border-line bg-ink-900 px-2.5 py-1.5 text-[12px] text-chalk"
          >
            {LIMIT_OPTIONS.map((value) => (
              <option key={value} value={value}>
                Top {value}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="grid items-start gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <RecordCard key={card.title} {...card} />
        ))}
      </div>

      <p className="text-xs text-mute">
        Top {limit} in each list. Super overs are excluded. All figures cover the
        IPL 2008-2026 archive.
      </p>
    </div>
  )
}