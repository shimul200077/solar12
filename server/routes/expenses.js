import express from 'express'
import { 
    getExpenses, 
    getExpenseById, 
    createExpense, 
    updateExpense,
    approveExpense,
    getExpenseStatistics,
    getProfitCalculation
} from '../controllers/expenses.js'

const router = express.Router()

router.get('/', getExpenses)
router.get('/statistics', getExpenseStatistics)
router.get('/profit-calculation', getProfitCalculation)
router.get('/:id', getExpenseById)
router.post('/', createExpense)
router.put('/:id', updateExpense)
router.patch('/:id/approve', approveExpense)

export default router
