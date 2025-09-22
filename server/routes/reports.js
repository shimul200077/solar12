import express from 'express'
import auth from '../middleware/auth.js'
import { 
    getSalesReport, 
    getCustomerReport, 
    getFinancialReport,
    getInstallationReport,
    getServiceReport,
    getCAReport,
    exportCAReport,
    emailCAReport,
    whatsappCAReport
} from '../controllers/reports.js'

const router = express.Router()

router.get('/sales', auth, getSalesReport)
router.get('/customers', auth, getCustomerReport)
router.get('/financial', auth, getFinancialReport)
router.get('/installations', auth, getInstallationReport)
router.get('/services', auth, getServiceReport)
// Test endpoint without auth
router.get('/test', (req, res) => {
    res.json({ success: true, message: 'Reports API is working' })
})

// CA Reports endpoints
router.get('/ca-reports', getCAReport)
router.get('/ca-reports/export', exportCAReport) // Export with format param
router.post('/ca-reports/email', emailCAReport) // Email CA reports
router.post('/ca-reports/whatsapp', whatsappCAReport) // WhatsApp CA reports

export default router
