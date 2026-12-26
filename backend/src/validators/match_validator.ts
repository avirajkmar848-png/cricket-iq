import { z } from 'zod'

export const matchListQuerySchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
  teamId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
})