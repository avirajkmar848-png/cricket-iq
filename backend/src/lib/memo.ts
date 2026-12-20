/**
 * Tiny in-memory cache for read-only analytics.
 * The IPL archive never changes while the server runs, so a result can be
 * reused. Restart the backend after re-seeding or importing new data.
 */
const MAX_ENTRIES = 200
const store = new Map<string, Promise<unknown>>()

export function memo<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key)
  if (hit) {
    // Move to the end so recently used entries are evicted last.
    store.delete(key)
    store.set(key, hit)
    return hit as Promise<T>
  }

  // Cache the promise, not just the result: two identical requests that
  // arrive together share one database query.
  const promise = load().catch((error) => {
    // Never remember a failure.
    store.delete(key)
    throw error
  })

  store.set(key, promise)
  if (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value
    if (oldest !== undefined) store.delete(oldest)
  }

  return promise
}