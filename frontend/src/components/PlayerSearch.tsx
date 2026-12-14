import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchPlayers } from '../api/players'
import type { PlayerSummary } from '../api/types'

export default function PlayerSearch() {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<PlayerSummary[]>([])
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const trimmed = term.trim()

    if (trimmed.length < 2) {
      setResults([])
      return
    }

    let active = true

    // Debounce: wait until typing pauses for 300ms.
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

  function goTo(player: PlayerSummary) {
    setTerm('')
    setResults([])
    setOpen(false)
    navigate(`/players/${player.id}`)
  }

  return (
    <div className="relative ml-auto w-64">
      <input
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => setOpen(results.length > 0)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && results[0]) goTo(results[0])
          if (event.key === 'Escape') setOpen(false)
        }}
        placeholder="Search players…"
        className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
      />

      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-xl">
          {results.map((player) => (
            <li key={player.id}>
              <button
                onMouseDown={(event) => {
                  event.preventDefault()
                  goTo(player)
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
  )
}