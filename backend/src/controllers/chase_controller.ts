import type { Request, Response } from 'express'
import { chaseQuerySchema } from '../validators/chase_validator.js'
import { getChaseSummary } from '../services/chase_service.js'

export const getChaseSummaryHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = chaseQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  try {
    const data = await getChaseSummary({ season: query.data.season })
    res.status(200).json({ success: true, data })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chase summary',
    })
  }
}