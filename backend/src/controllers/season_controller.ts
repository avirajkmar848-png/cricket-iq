import type { Request, Response } from 'express'
import { listSeasons } from '../analytics/seasons.js'

export const getSeasonsHandler = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const data = await listSeasons()
    res.status(200).json({ success: true, count: data.length, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch seasons',
    })
  }
}