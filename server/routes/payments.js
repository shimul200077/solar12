import express from 'express'
import { 
    getPayments, 
    getPaymentById, 
    createPayment, 
    updatePayment,
    getPaymentStatistics,
    getPendingPayments
} from '../controllers/payments.js'

const router = express.Router()

router.get('/', getPayments)
router.get('/statistics', getPaymentStatistics)
router.get('/pending', getPendingPayments)
router.get('/:id', getPaymentById)
router.post('/', createPayment)
router.put('/:id', updatePayment)

export default router
