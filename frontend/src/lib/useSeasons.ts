import { useEffect, useState } from 'react'
import { getSeasons } from '../api/reference'
import type { SeasonSummary } from '../api/types'

/**
 * The season list is the same for every screen. Two pages already fetch it
 * with their own effect; new pages should use this instead of a third copy.
 */
export function useSeasons(): SeasonSummary[] {
  const [seasons, setSeasons] = useState<SeasonSummary[]>([])

  useEffect(() => {
    let active = true

    getSeasons()
      .then((response) => {
        if (active) setSeasons(response.data)
      })
      .catch(() => {
        if (active) setSeasons([])
      })

    return () => {
      active = false
    }
  }, [])

  return seasons
}