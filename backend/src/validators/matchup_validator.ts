import { z } from 'zod'
import { PHASES } from './stats_validator.js'

export const matchupFilterSchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
  phase: z.enum(PHASES).optional(),
})

export const matchupQuerySchema = matchupFilterSchema.extend({
  minBalls: z.coerce.number().int().min(0).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

export const headToHeadQuerySchema = matchupFilterSchema.extend({
  batterId: z.coerce.number().int().positive(),
  bowlerId: z.coerce.number().int().positive(),
})