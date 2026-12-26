import { Router } from 'express'
import {
  getMatchHandler,
  getMatchesHandler,
} from '../controllers/match_controller.js'

const router = Router()

router.get('/', getMatchesHandler)
router.get('/:id', getMatchHandler)

export default router