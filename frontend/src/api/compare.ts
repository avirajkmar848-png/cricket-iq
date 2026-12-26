import { api } from './client'
import { toQuery } from '../lib/query'
import type {
  BattingStats,
  BowlingStats,
  CompareResponse,
  RadarResponse
} from './types'

type CompareParams = {
  season?: number | null
  phase?: 'POWERPLAY' | 'MIDDLE' | 'DEATH' | 'SUPEROVER' | null
  venue?: string | null
  opponent?: string | null
  bowlingType?: 'PACE' | 'SPIN' | 'UNKNOWN' | null
}

export const compareBatting = (
  aId: number,
  bId: number,
  params: CompareParams = {},
) =>
  api.get<CompareResponse<BattingStats>>(
    `/compare/batting${toQuery({ aId, bId, ...params })}`,
  )

export const compareBowling = (
  aId: number,
  bId: number,
  params: CompareParams = {},
) =>
  api.get<CompareResponse<BowlingStats>>(
    `/compare/bowling${toQuery({ aId, bId, ...params })}`,
  )

  export type RadarDiscipline = 'batting' | 'bowling'

export const compareRadar = (
  aId: number,
  bId: number,
  discipline: RadarDiscipline,
  params: { season?: number | null } = {},
) =>
  api.get<RadarResponse>(
    `/compare/radar${toQuery({ aId, bId, discipline, ...params })}`,
  )