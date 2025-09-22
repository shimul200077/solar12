import express from 'express'
import { 
    getSettings, 
    updateSettings,
    updateCompanyDetails,
    updateTaxDetails,
    updateBankDetails,
    updateEmailSettings,
    updateWhatsAppSettings,
    updateInvoiceSettings,
    updateNotificationSettings
} from '../controllers/settings.js'

const router = express.Router()

router.get('/', getSettings)
router.put('/', updateSettings)
router.put('/company', updateCompanyDetails)
router.put('/tax', updateTaxDetails)
router.put('/bank', updateBankDetails)
router.put('/email', updateEmailSettings)
router.put('/whatsapp', updateWhatsAppSettings)
router.put('/invoice', updateInvoiceSettings)
router.put('/notifications', updateNotificationSettings)

export default router
