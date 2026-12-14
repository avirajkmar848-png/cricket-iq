import { useEffect, useState } from 'react'
import { searchPlayers } from '../api/players'
import type { PlayerSummary } from '../api/types'

type Props = {
  label: string
  selectedId: number | null
  selectedName: string | null
  onSelect: (player: PlayerSummary) => void
  onClear: () => void
}

export default function PlayerPicker({
  label,
  selectedId,
  selectedName,
  onSelect,
  onClear,
}: Props) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<PlayerSummary[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const trimmed = term.trim()

    if (trimmed.length < 2) {
      setResults([])
      return
    }

    let active = true

    const timer = setTimeout(() => {
      searchPlayers(trimmed)
        .then((response) => {
          if (active) {
            setResults(response.data)
            setOpen(true)
          }
        })
        .catch(() => {
          if (active) setResults([])
        })
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [term])

  function pick(player: PlayerSummary) {
    setTerm('')
    setResults([])
    setOpen(false)
    onSelect(player)
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>

      {selectedId ? (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
          <span className="truncate text-sm font-medium">
            {selectedName ?? `Player #${selectedId}`}
          </span>
          <button
            onClick={onClear}
            className="ml-3 shrink-0 text-xs text-slate-400 hover:text-rose-400"
          >
            Clear
          </button>
        </div>
      ) : (
        <div className="relative mt-2">
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onFocus={() => setOpen(results.length > 0)}
            onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            placeholder="Search player…"
            className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />

          {open && results.length > 0 && (
            <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-xl">
              {results.map((player) => (
                <li key={player.id}>
                  <button
                    onMouseDown={(event) => {
                      event.preventDefault()
                      pick(player)
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-slate-800"
                  >
                    {player.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}