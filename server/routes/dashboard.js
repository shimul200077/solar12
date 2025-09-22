import express from 'express'
import { getDashboardOverview, getSalesAnalytics } from '../controllers/dashboard.js'

const router = express.Router()

router.get('/overview', getDashboardOverview)
router.get('/analytics', getSalesAnalytics)

export default router
