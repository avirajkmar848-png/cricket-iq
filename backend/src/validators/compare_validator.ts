import { z } from 'zod'
import { statsFilterSchema } from './stats_validator.js'

export const compareQuerySchema = statsFilterSchema.extend({
  aId: z.coerce.number().int().positive(),
  bId: z.coerce.number().int().positive(),
})

export const radarQuerySchema = compareQuerySchema.extend({
  discipline: z.enum(['batting', 'bowling']),
})