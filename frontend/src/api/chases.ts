import { api } from './client'
import { toQuery } from '../lib/query'
import type { ChaseSummaryResponse } from './types'

export const getChaseSummary = (params: { season?: number | null } = {}) =>
  api.get<ChaseSummaryResponse>(`/chases${toQuery(params)}`)