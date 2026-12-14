import { z } from 'zod'

export const partnershipQuerySchema = z.object({
  season: z.coerce.number().int().min(2008).max(2026).optional(),
  minRuns: z.coerce.number().int().min(0).max(300).default(50),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
})