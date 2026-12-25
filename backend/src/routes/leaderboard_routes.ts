import { Router } from 'express'
import {
  getBattingLeaderboardHandler,
  getBowlingLeaderboardHandler,
  getBattingScatterHandler,
  getBowlingScatterHandler,
} from '../controllers/leaderboard_controller.js'

const router = Router()

router.get('/batting/scatter', getBattingScatterHandler)
router.get('/bowling/scatter', getBowlingScatterHandler)

router.get('/batting/:metric', getBattingLeaderboardHandler)
router.get('/bowling/:metric', getBowlingLeaderboardHandler)
export default router