import type { Request, Response } from 'express'
import { partnershipQuerySchema } from '../validators/partnership_validator.js'
import { listPartnerships } from '../services/partnership_service.js'

export const getPartnershipsHandler = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = partnershipQuerySchema.safeParse(req.query)

  if (!query.success) {
    res.status(400).json({
      success: false,
      errors: query.error.flatten().fieldErrors,
    })
    return
  }

  const { season, ...options } = query.data

  try {
    const result = await listPartnerships({ season }, options)

    res.status(200).json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({
      success: false,
      message: 'Failed to fetch partnerships',
    })
  }
}