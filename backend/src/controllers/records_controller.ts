import type { Request, Response } from 'express'
import { getRecords } from '../analytics/records.js'

export const getRecordsHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const raw = req.query.limit
  const limit = raw === undefined ? 5 : Number(raw)

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    res.status(400).json({
      success: false,
      message: 'limit must be an integer from 1 to 50',
    })
    return
  }

  try {
    const data = await getRecords(limit)
    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch records',
    })
  }
}