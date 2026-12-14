import { Router } from 'express'
import {
  getOverviewHandler,
  getSeasonsHandler,
  getTeamsHandler,
  getVenuesHandler,
} from '../controllers/reference_controller.js'

const router = Router()

router.get('/overview', getOverviewHandler)
router.get('/seasons', getSeasonsHandler)
router.get('/teams', getTeamsHandler)
router.get('/venues', getVenuesHandler)

export default router