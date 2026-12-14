import type { Request, Response } from 'express'
import {
  battingLeaderboardQuerySchema,
  battingMetricSchema,
  bowlingLeaderboardQuerySchema,
  bowlingMetricSchema,
  BATTING_METRICS,
  BOWLING_METRICS,
} from '../validators/leaderboard_validator.js'
import {
  listBattingLeaderboard,
  listBowlingLeaderboard,
} from '../services/leaderboard_service.js'

export const getBattingLeaderboardHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const metric = battingMetricSchema.safeParse(req.params.metric)

  if (!metric.success) {
    res.status(400).json({
      success: false,
      message: `Unknown batting metric. Use one of: ${BATTING_METRICS.join(', ')}`,
    })
    return
  }

  const validation = battingLeaderboardQuerySchema.safeParse(req.query)

  if (!validation.success) {
    res.status(400).json({
      success: false,
      errors: validation.error.flatten().fieldErrors,
    })
    return
  }

  // Separate the leaderboard options from the stats filters.
  const { limit, minBalls, minOuts, ...filter } = validation.data

  try {
    const rows = await listBattingLeaderboard(metric.data, filter, {
      limit,
      minBalls,
      minOuts,
    })

    res.status(200).json({
      success: true,
      metric: metric.data,
      count: rows.length,
      data: rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch batting leaderboard',
    })
  }
}

export const getBowlingLeaderboardHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const metric = bowlingMetricSchema.safeParse(req.params.metric)

  if (!metric.success) {
    res.status(400).json({
      success: false,
      message: `Unknown bowling metric. Use one of: ${BOWLING_METRICS.join(', ')}`,
    })
    return
  }

  const validation = bowlingLeaderboardQuerySchema.safeParse(req.query)

  if (!validation.success) {
    res.status(400).json({
      success: false,
      errors: validation.error.flatten().fieldErrors,
    })
    return
  }

  const { limit, minBalls, minWickets, ...filter } = validation.data

  try {
    const rows = await listBowlingLeaderboard(metric.data, filter, {
      limit,
      minBalls,
      minWickets,
    })

    res.status(200).json({
      success: true,
      metric: metric.data,
      count: rows.length,
      data: rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bowling leaderboard',
    })
  }
}