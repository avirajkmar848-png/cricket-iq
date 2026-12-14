import { Router } from 'express'
import {
  getBattingCompareHandler,
  getBowlingCompareHandler,
} from '../controllers/compare_controller.js'

const router = Router()

router.get('/batting', getBattingCompareHandler)
router.get('/bowling', getBowlingCompareHandler)

export default router