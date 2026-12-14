import { api } from './client'
import { toQuery } from '../lib/query'
import type { BattingStats, BowlingStats, SimilarResponse } from './types'

type Params = {
  season?: number | null
  minBalls?: number
  limit?: number
}

export const getSimilarBatters = (id: number, params: Params = {}) =>
  api.get<SimilarResponse<BattingStats>>(
    `/players/${id}/similar/batting${toQuery(params)}`,
  )

export const getSimilarBowlers = (id: number, params: Params = {}) =>
  api.get<SimilarResponse<BowlingStats>>(
    `/players/${id}/similar/bowling${toQuery(params)}`,
  )