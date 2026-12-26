import { api } from './client'
import { toQuery } from '../lib/query'
import type { MatchDetailResponse, MatchListResponse } from './types'

export type MatchListParams = {
  season?: number | null
  teamId?: number | null
  page?: number
  pageSize?: number
}

export const listMatches = (params: MatchListParams = {}) =>
  api.get<MatchListResponse>(`/matches${toQuery(params)}`)

export const getMatch = (id: number) =>
  api.get<MatchDetailResponse>(`/matches/${id}`)