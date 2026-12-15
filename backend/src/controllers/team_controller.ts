import type { Request, Response } from 'express'
import {
  getTeamProfile,
  listTeamsWithRecords,
} from '../analytics/teams.js'

export const getTeamsHandler = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const data = await listTeamsWithRecords()
    res.status(200).json({ success: true, count: data.length, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teams',
    })
  }
}

export const getTeamHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = Number(req.params.id)

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: 'Invalid team ID' })
    return
  }

  try {
    const data = await getTeamProfile(id)

    if (!data) {
      res.status(404).json({ success: false, message: 'Team not found' })
      return
    }

    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch team',
    })
  }
}