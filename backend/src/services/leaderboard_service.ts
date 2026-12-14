import {
  getBattingLeaderboard,
  getBowlingLeaderboard,
  type BattingMetric,
  type BowlingMetric,
  type LeaderboardOptions,
} from '../analytics/leaderboards.js'
import type { StatsFilter } from '../analytics/metrics.js'

export async function listBattingLeaderboard(
  metric: BattingMetric,
  filter: StatsFilter,
  options: LeaderboardOptions,
) {
  return getBattingLeaderboard(metric, filter, options)
}

export async function listBowlingLeaderboard(
  metric: BowlingMetric,
  filter: StatsFilter,
  options: LeaderboardOptions,
) {
  return getBowlingLeaderboard(metric, filter, options)
}