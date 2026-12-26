import type { Request, Response } from 'express'
import { compareQuerySchema,
  radarQuerySchema
 } from '../validators/compare_validator.js'
import {
  compareBattingByIds,
  compareBowlingByIds,
  compareRadarByIds
} from '../services/compare_service.js'

export const getBattingCompareHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = compareQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { aId, bId, ...filter } = query.data

  if (aId === bId) {
    res.status(400).json({
      success: false,
      message: 'Choose two different players',
    })
    return
  }

  try {
    const result = await compareBattingByIds(aId, bId, filter)

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      discipline: 'batting',
      ...result,
    })
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('No ')) {
      res.status(404).json({ success: false, message: error.message })
      return
    }

    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to compare batting',
    })
  }
}

export const getBowlingCompareHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = compareQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { aId, bId, ...filter } = query.data

  if (aId === bId) {
    res.status(400).json({
      success: false,
      message: 'Choose two different players',
    })
    return
  }

  try {
    const result = await compareBowlingByIds(aId, bId, filter)

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      discipline: 'bowling',
      ...result,
    })
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('No ')) {
      res.status(404).json({ success: false, message: error.message })
      return
    }

    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to compare bowling',
    })
  }
}

export const getRadarCompareHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = radarQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { aId, bId, discipline, ...filter } = query.data

  if (aId === bId) {
    res.status(400).json({
      success: false,
      message: 'Choose two different players',
    })
    return
  }

  try {
    const result = await compareRadarByIds(aId, bId, discipline, filter)

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({ success: true, ...result })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to compare radar',
    })
  }
}