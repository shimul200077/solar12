import express from 'express'
import { 
    getQuotations, 
    getQuotationById, 
    createQuotation, 
    updateQuotation, 
    sendQuotationEmail,
    acceptQuotation,
    rejectQuotation,
    generateHousingQuotationPDF,
    sendHousingQuotationEmail
} from '../controllers/quotations.js'
import { authenticateToken, checkPermission } from '../middleware/authMiddleware.js'

const router = express.Router()

// Get all quotations
router.get('/', authenticateToken, checkPermission('quotations', 'read'), getQuotations)

// Get quotation by ID
router.get('/:id', authenticateToken, checkPermission('quotations', 'read'), getQuotationById)

// Create new quotation
router.post('/', authenticateToken, checkPermission('quotations', 'create'), createQuotation)

// Update quotation
router.put('/:id', authenticateToken, checkPermission('quotations', 'update'), updateQuotation)

// Send quotation email
router.post('/:id/email', authenticateToken, checkPermission('quotations', 'update'), sendQuotationEmail)

// Accept quotation
router.post('/:id/accept', authenticateToken, checkPermission('quotations', 'update'), acceptQuotation)

// Reject quotation
router.post('/:id/reject', authenticateToken, checkPermission('quotations', 'update'), rejectQuotation)

// Generate housing quotation PDF
router.post('/housing/:id/pdf', authenticateToken, checkPermission('quotations', 'read'), generateHousingQuotationPDF)

// Send housing quotation email
router.post('/housing/:id/email', authenticateToken, checkPermission('quotations', 'update'), sendHousingQuotationEmail)

export default router
