import { Router } from 'express'
import { getHeadToHeadHandler } from '../controllers/matchup_controller.js'

const router = Router()

router.get('/head-to-head', getHeadToHeadHandler)

export default router