import { z } from 'zod'
import { statsFilterSchema } from './stats_validator.js'

export const BATTING_METRICS = ['runs', 'sr', 'avg', 'fours', 'sixes'] as const
export const BOWLING_METRICS = ['wickets', 'economy', 'average', 'dotPct','strikeRate'] as const

export const battingMetricSchema = z.enum(BATTING_METRICS)
export const bowlingMetricSchema = z.enum(BOWLING_METRICS)

export const battingLeaderboardQuerySchema = statsFilterSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  minBalls: z.coerce.number().int().min(0).max(10000).optional(),
  minOuts: z.coerce.number().int().min(0).max(1000).optional(),
})

export const bowlingLeaderboardQuerySchema = statsFilterSchema.extend({
  limit: z.coerce.number().int().min(1).max(100).optional(),
  minBalls: z.coerce.number().int().min(0).max(10000).optional(),
  minWickets: z.coerce.number().int().min(0).max(1000).optional(),
})

export const battingScatterQuerySchema = statsFilterSchema.extend({
  minBalls: z.coerce.number().int().min(0).max(10000).optional(),
  minOuts: z.coerce.number().int().min(0).max(1000).optional(),
})

export const bowlingScatterQuerySchema = statsFilterSchema.extend({
  minBalls: z.coerce.number().int().min(0).max(10000).optional(),
  minWickets: z.coerce.number().int().min(0).max(1000).optional(),
})