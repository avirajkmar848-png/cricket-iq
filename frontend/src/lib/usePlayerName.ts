import { useEffect, useState } from 'react'
import { getPlayerProfile } from '../api/players'

/**
 * The URL only carries ids, so a deep link has no names to show.
 * Resolve them once per id instead of stuffing names into the query string.
 */
export function usePlayerName(id: number | null) {
  const [name, setName] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setName(null)
      return
    }

    let active = true

    getPlayerProfile(id)
      .then((response) => {
        if (active) setName(response.data.player.name)
      })
      .catch(() => {
        if (active) setName(null)
      })

    return () => {
      active = false
    }
  }, [id])

  return name
}