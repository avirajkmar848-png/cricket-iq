import { Router } from 'express'
import { getRecordsHandler } from '../controllers/records_controller.js'

const router = Router()

router.get('/', getRecordsHandler)

export default router