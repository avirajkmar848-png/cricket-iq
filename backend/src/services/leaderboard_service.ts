import {
  getBattingLeaderboard,
  getBowlingLeaderboard,
  type BattingMetric,
  type BowlingMetric,
  type LeaderboardOptions,
  type BattingScatterOptions,
  type BowlingScatterOptions,
  getBattingScatter,
  getBowlingScatter,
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
export async function listBattingScatter(
  filter: StatsFilter,
  options: BattingScatterOptions,
) {
  return getBattingScatter(filter, options)
}

export async function listBowlingScatter(
  filter: StatsFilter,
  options: BowlingScatterOptions,
) {
  return getBowlingScatter(filter, options)
}