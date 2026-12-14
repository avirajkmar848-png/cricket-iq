import { api } from './client'
import { toQuery } from '../lib/query'
import type {
  BatterVsBowlerRow,
  BowlerVsBatterRow,
  HeadToHeadResponse,
  MatchupResponse,
} from './types'

type MatchupParams = {
  season?: number | null
  phase?: 'POWERPLAY' | 'MIDDLE' | 'DEATH' | 'SUPEROVER' | null
  minBalls?: number
  limit?: number
}

export const getBowlersFaced = (id: number, params: MatchupParams = {}) =>
  api.get<MatchupResponse<BatterVsBowlerRow>>(
    `/players/${id}/matchups/bowlers${toQuery(params)}`,
  )

export const getBattersFaced = (id: number, params: MatchupParams = {}) =>
  api.get<MatchupResponse<BowlerVsBatterRow>>(
    `/players/${id}/matchups/batters${toQuery(params)}`,
  )

export const getHeadToHead = (
  batterId: number,
  bowlerId: number,
  params: { season?: number | null } = {},
) =>
  api.get<HeadToHeadResponse>(
    `/matchups/head-to-head${toQuery({ batterId, bowlerId, ...params })}`,
  )