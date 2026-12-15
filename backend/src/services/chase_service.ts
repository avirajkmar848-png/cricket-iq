import {
  getChaseSummary as queryChaseSummary,
  type ChaseFilter,
} from '../analytics/chases.js'

export async function getChaseSummary(filter: ChaseFilter) {
  return queryChaseSummary(filter)
}