import express from 'express'
import { 
    sendMessage,
    sendInvoiceWhatsApp,
    sendQuotationWhatsApp,
    sendPaymentReminderWhatsApp,
    sendInstallationUpdateWhatsApp,
    sendTemplateMessage,
    getWhatsAppStatus
} from '../controllers/whatsapp.js'

const router = express.Router()

// Enhanced WhatsApp routes
router.get('/status', getWhatsAppStatus)
router.post('/send-message', sendMessage)
router.post('/send-template', sendTemplateMessage)

// Document sending routes
router.post('/invoices/:id/send', sendInvoiceWhatsApp)
router.post('/quotations/:id/send', sendQuotationWhatsApp)

// Notification routes
router.post('/invoices/:id/payment-reminder', sendPaymentReminderWhatsApp)
router.post('/installations/:id/update', sendInstallationUpdateWhatsApp)

// Legacy route for backward compatibility
router.post('/send-quotation', sendQuotationWhatsApp)

export default router;
