import type { Request, Response } from 'express'
import {
  searchQuerySchema,
  statsFilterSchema,
} from '../validators/stats_validator.js'
import { getPlayerProfile, searchPlayers } from '../services/stats_service.js'

export const searchPlayersHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const validation = searchQuerySchema.safeParse(req.query)

  if (!validation.success) {
    res.status(400).json({
      success: false,
      errors: validation.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const players = await searchPlayers(validation.data.q, validation.data.limit)

    res.status(200).json({
      success: true,
      count: players.length,
      data: players,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to search players',
    })
  }
}

export const getPlayerProfileHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({
      success: false,
      message: 'Invalid player ID',
    })
    return
  }

  const validation = statsFilterSchema.safeParse(req.query)

  if (!validation.success) {
    res.status(400).json({
      success: false,
      errors: validation.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const profile = await getPlayerProfile(id, validation.data)

    if (!profile) {
      res.status(404).json({
        success: false,
        message: 'Player not found',
      })
      return
    }

    res.status(200).json({
      success: true,
      data: profile,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch player profile',
    })
  }
}