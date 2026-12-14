import { Router } from 'express'
import { getPartnershipsHandler } from '../controllers/partnership_controller.js'

const router = Router()

router.get('/', getPartnershipsHandler)

export default router