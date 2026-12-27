import { Prisma } from '../generated/prisma/client.js'
import type { StatsFilter } from './metrics.js'

/**
 * Shared WHERE fragment. The query must use these aliases:
 *   d   -> deliveries
 *   v   -> venues
 *   opp -> the opposing team (bowling team when batting, batting team when bowling)
 *   bp  -> the bowler of the ball
 */
export function filterSql(filter: StatsFilter): Prisma.Sql {
  const season = filter.season ?? null
  const phase = filter.phase ?? null
  const venue = filter.venue ?? null
  const opponent = filter.opponent ?? null
  const bowlingType = filter.bowlingType ?? null

  return Prisma.sql`
    AND (${season}::int IS NULL OR d."season" = ${season}::int)
    AND (${phase}::text IS NULL OR d."phase"::text = ${phase}::text)
    AND (${phase}::text = 'SUPEROVER' OR NOT d."isSuperOver")
    AND (${venue}::text IS NULL OR v.name = ${venue}::text)
    AND (${opponent}::text IS NULL OR opp.name = ${opponent}::text)
    AND (${bowlingType}::text IS NULL OR bp."bowlingType"::text = ${bowlingType}::text)
  `
}
