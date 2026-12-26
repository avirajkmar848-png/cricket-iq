import type { Request, Response } from 'express'
import { matchListQuerySchema } from '../validators/match_validator.js'
import { getMatchById, listMatchSummaries } from '../services/match_service.js'

export const getMatchesHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = matchListQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const result = await listMatchSummaries(query.data)
    res.status(200).json({ success: true, ...result })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch matches',
    })
  }
}

export const getMatchHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: 'Invalid match ID' })
    return
  }

  try {
    const data = await getMatchById(id)

    if (!data) {
      res.status(404).json({ success: false, message: 'Match not found' })
      return
    }

    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch match',
    })
  }
}