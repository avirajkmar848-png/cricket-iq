import { Router } from 'express'
import {
  getBattingCompareHandler,
  getBowlingCompareHandler,
  getRadarCompareHandler,
} from '../controllers/compare_controller.js'

const router = Router()

router.get('/batting', getBattingCompareHandler)
router.get('/bowling', getBowlingCompareHandler)
router.get('/radar', getRadarCompareHandler)

export default router