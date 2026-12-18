import { Router } from 'express'
import { getSeasonsHandler } from '../controllers/season_controller.js'

const router = Router()

router.get('/', getSeasonsHandler)

export default router