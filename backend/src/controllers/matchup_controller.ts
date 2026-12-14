import type { Request, Response } from 'express'
import {
  headToHeadQuerySchema,
  matchupQuerySchema,
} from '../validators/matchup_validator.js'
import {
  getHeadToHeadByIds,
  listBattersFaced,
  listBowlersFaced,
} from '../services/matchup_service.js'

function parseId(raw: string | string[]): number | null {
  if (typeof raw !== 'string') return null

  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const getBowlersFacedHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const query = matchupQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { minBalls, limit, ...filter } = query.data

  try {
    const result = await listBowlersFaced(id, filter, { minBalls, limit })

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bowlers faced',
    })
  }
}

export const getBattersFacedHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = parseId(req.params.id)

  if (id === null) {
    res.status(400).json({ success: false, message: 'Invalid player ID' })
    return
  }

  const query = matchupQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { minBalls, limit, ...filter } = query.data

  try {
    const result = await listBattersFaced(id, filter, { minBalls, limit })

    if (!result) {
      res.status(404).json({ success: false, message: 'Player not found' })
      return
    }

    res.status(200).json({
      success: true,
      count: result.rows.length,
      player: result.player,
      data: result.rows,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch batters faced',
    })
  }
}

export const getHeadToHeadHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = headToHeadQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { batterId, bowlerId, ...filter } = query.data

  try {
    const result = await getHeadToHeadByIds(batterId, bowlerId, filter)

    if (!result) {
      res.status(404).json({
        success: false,
        message: 'Batter or bowler not found',
      })
      return
    }

    res.status(200).json({
      success: true,
      batter: result.batter,
      bowler: result.bowler,
      data: result.data,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch head-to-head',
    })
  }
}