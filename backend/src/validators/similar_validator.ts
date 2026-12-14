import { z } from 'zod'

export const similarQuerySchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
  minBalls: z.coerce.number().int().min(100).max(10000).default(500),
  limit: z.coerce.number().int().min(1).max(20).default(5),
})