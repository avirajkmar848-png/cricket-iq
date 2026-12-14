type QueryValue = string | number | null | undefined

/**
 * Builds "?a=1&b=2" while skipping null/undefined/empty values.
 * Without this, an empty season would be sent as "?season=" and
 * your zod schema would reject it with a 400.
 */
export function toQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }

  const query = search.toString()
  return query ? `?${query}` : ''
}