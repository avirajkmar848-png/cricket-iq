import { api } from './client'
import { toQuery } from '../lib/query'
import type { PartnershipListResponse } from './types'

export const browsePartnerships = (
  params: {
    season?: number | null
    minRuns?: number
    page?: number
    pageSize?: number
  } = {},
) => api.get<PartnershipListResponse>(`/partnerships${toQuery(params)}`)