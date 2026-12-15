import { z } from 'zod'

export const chaseQuerySchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
})