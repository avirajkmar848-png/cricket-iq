import type { Request, Response } from 'express'
import { statsFilterSchema } from '../validators/stats_validator.js'
import {
  battingSplitDimensionSchema,
  bowlingSplitDimensionSchema,
} from '../validators/split_validator.js'
import {
  getPlayerBattingSplits,
  getPlayerBowlingSplits,
} from '../services/split_service.js'

function parseId(raw: string | string[]): number | null {
  if (typeof raw !== 'string') return null

  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const getBattingSplitsHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const dimension = battingSplitDimensionSchema.safeParse(req.params.dimension)

  if (!dimension.success) {
    res.status(400).json({
      success: false,
      message: 'Unknown dimension. Use phase, opponent, venue , bowlingType or bowlerStyle',
    })
    return
  }

  const filter = statsFilterSchema.safeParse(req.query)

  if (!filter.success) {
    res.status(400).json({
      success: false,
      errors: filter.error.flatten().fieldErrors,
    })
    return
  }

    try {
    const result = await getPlayerBattingSplits(id, dimension.data, filter.data)

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      dimension: dimension.data,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch batting splits',
    })
  }
}

export const getBowlingSplitsHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const dimension = bowlingSplitDimensionSchema.safeParse(req.params.dimension)

  if (!dimension.success) {
    res.status(400).json({
      success: false,
      message: 'Unknown dimension. Use phase, opponent, venue or batterHand',
    })
    return
  }

  const filter = statsFilterSchema.safeParse(req.query)

  if (!filter.success) {
    res.status(400).json({
      success: false,
      errors: filter.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const result = await getPlayerBowlingSplits(id, dimension.data, filter.data)

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      dimension: dimension.data,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bowling splits',
    })
  }
}