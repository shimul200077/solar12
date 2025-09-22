import express from 'express'

import { 
    getInvoices, 
    createInvoice, 
    getInvoice, 
    updateInvoice, 
    deleteInvoice, 
    getInvoicesByUser, 
    getTotalCount,
    sendInvoice,
    downloadInvoicePDF,
    downloadSimplePDF,
    updateInvoiceStatus,
    getInvoiceStats
} from '../controllers/invoices.js'

const router = express.Router()

// Enhanced invoice routes
router.get('/', getInvoices)
router.get('/stats', getInvoiceStats)
router.get('/:id', getInvoice)
router.post('/', createInvoice)
router.put('/:id', updateInvoice)
router.delete('/:id', deleteInvoice)

// Invoice operations
router.post('/:id/send', sendInvoice)
router.get('/:id/download', downloadInvoicePDF)
router.get('/:id/pdf', downloadSimplePDF)
router.patch('/:id/status', updateInvoiceStatus)

// Legacy routes for backward compatibility
router.get('/creator', getInvoicesByUser)
router.get('/count', getTotalCount)

export default router