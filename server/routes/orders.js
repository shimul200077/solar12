import express from 'express'
import { 
    getOrders, 
    getOrderById, 
    createOrder, 
    updateOrder, 
    updateOrderStatus,
    scheduleInstallation,
    getOrderStatistics
} from '../controllers/orders.js'

const router = express.Router()

router.get('/', getOrders)
router.get('/statistics', getOrderStatistics)
router.get('/:id', getOrderById)
router.post('/', createOrder)
router.put('/:id', updateOrder)
router.patch('/:id/status', updateOrderStatus)
router.patch('/:id/schedule-installation', scheduleInstallation)

export default router
