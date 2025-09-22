import express from 'express'
import { 
    getDealers, 
    getDealerById, 
    createDealer, 
    updateDealer, 
    deleteDealer,
    getDealerStats,
    getDealerPricingHistory,
    updateDealerStatus,
    addDealerBrand,
    updateDealerBrand,
    deleteDealerBrand
} from '../controllers/dealersFixed.js'

const router = express.Router()

// Dealer routes
router.get('/', getDealers)
router.get('/stats', getDealerStats)
router.get('/:id', getDealerById)
router.post('/', createDealer)
router.put('/:id', updateDealer)
router.delete('/:id', deleteDealer)

// Dealer specific operations
router.get('/pricing-history/:dealerEmail', getDealerPricingHistory)
router.patch('/:id/status', updateDealerStatus)

// Brand lines for a dealer
router.post('/:id/brands', addDealerBrand)
router.put('/:id/brands/:brandId', updateDealerBrand)
router.delete('/:id/brands/:brandId', deleteDealerBrand)

export default router
