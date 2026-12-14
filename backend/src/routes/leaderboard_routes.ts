import { Router } from 'express'
import {
  getBattingLeaderboardHandler,
  getBowlingLeaderboardHandler,
} from '../controllers/leaderboard_controller.js'

const router = Router()

router.get('/batting/:metric', getBattingLeaderboardHandler)
router.get('/bowling/:metric', getBowlingLeaderboardHandler)

export default router