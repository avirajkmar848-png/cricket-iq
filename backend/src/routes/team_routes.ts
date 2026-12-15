import { Router } from 'express'
import {
  getTeamHandler,
  getTeamsHandler,
} from '../controllers/team_controller.js'

const router = Router()

router.get('/', getTeamsHandler)
router.get('/:id', getTeamHandler)

export default router