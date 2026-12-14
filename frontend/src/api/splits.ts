import { api } from './client'
import { toQuery } from '../lib/query'
import type {
  BattingSplitRow,
  BowlingSplitRow,
  SplitResponse,
} from './types'

export type SplitDimension =
  | 'phase'
  | 'opponent'
  | 'venue'
  | 'bowlingType'
  | 'bowlerStyle'
export type BowlingSplitDimension = 'phase' | 'opponent' | 'venue' | 'batterHand'

type Params = { season?: number | null }

export const getBattingSplits = (
  id: number,
  dimension: SplitDimension,
  params: Params = {},
) =>
  api.get<SplitResponse<BattingSplitRow>>(
    `/players/${id}/splits/batting/${dimension}${toQuery(params)}`,
  )

export const getBowlingSplits = (
  id: number,
  dimension: BowlingSplitDimension,
  params: Params = {},
) =>
  api.get<SplitResponse<BowlingSplitRow>>(
    `/players/${id}/splits/bowling/${dimension}${toQuery(params)}`,
  )