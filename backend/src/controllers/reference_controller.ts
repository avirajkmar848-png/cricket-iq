import type { Request, Response } from 'express'
import { playerListQuerySchema } from '../validators/reference_validator.js'
import {
  getOverview,
  listPlayers,
  listSeasons,
  listTeams,
  listVenues,
} from '../services/reference_service.js'

/**
 * All reference endpoints have identical behaviour: load a list,
 * return { success, count, data }. The factory avoids three copies
 * of the same try/catch.
 */
function referenceHandler(loader: () => Promise<unknown[]>, message: string) {
  return async (_req: Request, res: Response): Promise<void> => {
    try {
      const data = await loader()

      res.status(200).json({
        success: true,
        count: data.length,
        data,
      })
    } catch (error) {
      console.error(error)
      res.status(500).json({ success: false, message })
    }
  }
}

export const getSeasonsHandler = referenceHandler(
  listSeasons,
  'Failed to fetch seasons',
)

export const getTeamsHandler = referenceHandler(listTeams, 'Failed to fetch teams')

export const getVenuesHandler = referenceHandler(
  listVenues,
  'Failed to fetch venues',
)

export const getPlayerListHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = playerListQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const result = await listPlayers(query.data)

    res.status(200).json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch players',
    })
  }
}

export const getOverviewHandler = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const data = await getOverview()

    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch overview',
    })
  }
}