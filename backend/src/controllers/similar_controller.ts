import type { Request, Response } from 'express'
import { similarQuerySchema } from '../validators/similar_validator.js'
import {
  listSimilarBatters,
  listSimilarBowlers,
} from '../services/similar_service.js'

function parseId(raw: string | string[]): number | null {
  if (typeof raw !== 'string') return null

  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const getSimilarBattersHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const query = similarQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const result = await listSimilarBatters(id, query.data)

    if (result.kind === 'no-player') {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    if (result.kind === 'no-data') {
      res.status(404).json({
        success: false,
        message: `Not enough batting data: ${query.data.minBalls} balls minimum`,
      })
      return
    }

    res.status(200).json({
      success: true,
      discipline: 'batting',
      minBalls: query.data.minBalls,
      season: query.data.season ?? null,
      cohort: result.cohort,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to find similar batters',
    })
  }
}

export const getSimilarBowlersHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const query = similarQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const result = await listSimilarBowlers(id, query.data)

    if (result.kind === 'no-player') {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    if (result.kind === 'no-data') {
      res.status(404).json({
        success: false,
        message: `Not enough bowling data: ${query.data.minBalls} balls minimum`,
      })
      return
    }

    res.status(200).json({
      success: true,
      discipline: 'bowling',
      minBalls: query.data.minBalls,
      season: query.data.season ?? null,
      cohort: result.cohort,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to find similar bowlers',
    })
  }
}