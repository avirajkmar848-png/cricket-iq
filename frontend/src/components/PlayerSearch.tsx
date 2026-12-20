import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchPlayers } from '../api/players'
import type { PlayerSummary } from '../api/types'

type Props = {
  className?: string
}

export default function PlayerSearch({ className = 'w-64' }: Props) {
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
        <div className={`relative ${className}`}>      <input
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        onFocus={() => setOpen(results.length > 0)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && results[0]) goTo(results[0])
          if (event.key === 'Escape') setOpen(false)
        }}
        placeholder="Search players…"
        className="w-full rounded-md border border-line bg-ink-900 px-3 py-1.5 text-[13px] text-chalk placeholder:text-mute focus:border-accent/70 focus:outline-none"      />

      {open && results.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-line bg-ink-900 shadow-2xl shadow-black/60">
          {results.map((player) => (
            <li key={player.id}>
              <button
                onMouseDown={(event) => {
                  event.preventDefault()
                  goTo(player)
                }}
                className="w-full px-3 py-2 text-left text-[13px] text-dim hover:bg-ink-850 hover:text-chalk"              >
                {player.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}