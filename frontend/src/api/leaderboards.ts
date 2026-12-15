import { api } from './client'
import { toQuery } from '../lib/query'
import type {
  BattingMetric,
  BattingStats,
  BowlingMetric,
  BowlingStats,
  LeaderboardResponse,
  Phase,
} from './types'

type LeaderboardParams = {
  season?: number | null
  phase?: Phase | null
  limit?: number
  minBalls?: number
  minOuts?: number
  minWickets?: number
}

export const getBattingLeaderboard = (
  metric: BattingMetric,
  params: LeaderboardParams = {},
) =>
  api.get<LeaderboardResponse<BattingStats>>(
    `/leaderboards/batting/${metric}${toQuery(params)}`,
  )

export const getBowlingLeaderboard = (
  metric: BowlingMetric,
  params: LeaderboardParams = {},
) =>
  api.get<LeaderboardResponse<BowlingStats>>(
    `/leaderboards/bowling/${metric}${toQuery(params)}`,
  )

  