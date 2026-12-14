import { z } from 'zod'

export const battingSplitDimensionSchema = z.enum([
  'phase',
  'opponent',
  'venue',
  'bowlingType',
  'bowlerStyle',
])

export const bowlingSplitDimensionSchema = z.enum([
  'phase',
  'opponent',
  'venue',
  'batterHand',
])

export type BowlingDimension = z.infer<typeof bowlingSplitDimensionSchema>