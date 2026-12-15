import { Router } from 'express'
import { getChaseSummaryHandler } from '../controllers/chase_controller.js'

const router = Router()

router.get('/', getChaseSummaryHandler)

export default router