import { z } from 'zod'

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2, 'Search term must be at least 2 characters').max(40),
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

export const PHASES = ['POWERPLAY', 'MIDDLE', 'DEATH', 'SUPEROVER'] as const
const BOWLING_TYPES = ['PACE', 'SPIN', 'UNKNOWN'] as const

export const statsFilterSchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
  phase: z.enum(PHASES).optional(),
  venue: z.string().trim().min(1).max(120).optional(),
  opponent: z.string().trim().min(1).max(80).optional(),
  bowlingType: z.enum(BOWLING_TYPES).optional(),
})
