import express from 'express'
import { 
    getCustomers, 
    getCustomerById, 
    createCustomer, 
    updateCustomer, 
    deleteCustomer,
    getCustomerStatistics,
    searchCustomers
} from '../controllers/customers.js'

const router = express.Router()

router.get('/', getCustomers)
router.get('/statistics', getCustomerStatistics)
router.get('/search', searchCustomers)
router.get('/:id', getCustomerById)
router.post('/', createCustomer)
router.put('/:id', updateCustomer)
router.delete('/:id', deleteCustomer)

export default router
