import type { Request, Response } from 'express'
import { getRecords } from '../analytics/records.js'

export const getRecordsHandler = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const data = await getRecords()
    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch records',
    })
  }
}