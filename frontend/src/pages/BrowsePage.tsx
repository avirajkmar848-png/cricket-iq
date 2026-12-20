import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { browsePlayers } from '../api/players'
import { fmtInt } from '../lib/format'
import type { PlayerListResponse } from '../api/types'

const PAGE_SIZE = 50

const BTN =
  'rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40'

export default function BrowsePage() {
  const [params, setParams] = useSearchParams()

  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const q = params.get('q') ?? ''

  const [term, setTerm] = useState(q)
  const [response, setResponse] = useState<PlayerListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Back/forward changes the URL without the input being touched.
  useEffect(() => {
    setTerm(q)
  }, [q])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    browsePlayers({ page, pageSize: PAGE_SIZE, q: q || undefined })
      .then((result) => {
        if (active) setResponse(result)
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Failed to load players')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [page, q])

  function go(next: { page?: number; q?: string | null }) {
    const copy = new URLSearchParams(params)

    if (next.q !== undefined) {
      if (next.q) copy.set('q', next.q)
      else copy.delete('q')
    }

    if (next.page !== undefined) {
      if (next.page > 1) copy.set('page', String(next.page))
      else copy.delete('page')
    }

    // push, not replace: paging is real navigation and Back should undo it.
    setParams(copy)
  }

  const total = response?.total ?? 0
  const totalPages = response?.totalPages ?? 0
  const rows = response?.data ?? []
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">Players</h1>
          <p className="mt-1 text-sm text-slate-400">
            {response ? `${fmtInt(total)} players, A → Z` : 'Loading…'}
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            go({ page: 1, q: term.trim() || null })
          }}
          className="flex gap-2"
        >
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            maxLength={40}
            placeholder="Filter by name…"
            className="w-56 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button type="submit" className={BTN}>
            Filter
          </button>
        </form>
      </div>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {!error && loading && <p className="text-sm text-slate-400">Loading players…</p>}

      {!error && !loading && rows.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          {total === 0 ? (
            <>
              No player name contains “{q}”.{' '}
              <button
                onClick={() => go({ page: 1, q: null })}
                className="text-emerald-400 hover:underline"
              >
                Clear filter
              </button>
            </>
          ) : (
            <>
              Page {page} is past the end — there {totalPages === 1 ? 'is' : 'are'}{' '}
              {totalPages} {totalPages === 1 ? 'page' : 'pages'}.{' '}
              <button
                onClick={() => go({ page: 1 })}
                className="text-emerald-400 hover:underline"
              >
                Go to page 1
              </button>
            </>
          )}
        </div>
      )}

      {!error && !loading && rows.length > 0 && (
        <>
          <ul className="divide-y divide-slate-800 overflow-hidden rounded-lg border border-slate-800 bg-slate-900/40">
            {rows.map((player) => (
              <li key={player.id}>
                <Link
                  to={`/players/${player.id}`}
                  className="flex items-center justify-between px-4 py-3 text-sm transition-colors hover:bg-slate-900"
                >
                  <span className="font-medium">{player.name}</span>
                  <span className="text-xs tabular-nums text-slate-500">
                    #{player.id}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Showing {fmtInt(from)}–{fmtInt(to)} of {fmtInt(total)}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                className={BTN}
                disabled={page <= 1}
                onClick={() => go({ page: 1 })}
              >
                First
              </button>
              <button
                className={BTN}
                disabled={page <= 1}
                onClick={() => go({ page: page - 1 })}
              >
                Prev
              </button>
              <span className="px-2 py-1.5 text-sm text-slate-400">
                Page {page} of {totalPages || 1}
              </span>
              <button
                className={BTN}
                disabled={page >= totalPages}
                onClick={() => go({ page: page + 1 })}
              >
                Next
              </button>
              <button
                className={BTN}
                disabled={page >= totalPages}
                onClick={() => go({ page: totalPages })}
              >
                Last
              </button>
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-slate-500">
        Names are stored as “initial + surname”, so filtering <code>koh</code>{' '}
        finds the Kohlis but <code>virat</code> does not find V Kohli — it finds
        Virat Singh. Use the header search for relevance-ranked matches.
      </p>
    </div>
  )
}