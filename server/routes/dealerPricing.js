import express from 'express'
import { 
    getAllDealerPricing, 
    getDealerPricingByDealer, 
    createDealerPricing, 
    updateDealerPricing, 
    getDealerPricing, 
    deleteDealerPricing,
    getProfitAnalysis 
} from '../controllers/dealerPricing.js'

const router = express.Router()

// Get all pricing records
router.get('/', getAllDealerPricing)

// Get pricing records by dealer
router.get('/dealer', getDealerPricingByDealer)

// Get profit analysis
router.get('/analysis', getProfitAnalysis)

// Get single pricing record
router.get('/:id', getDealerPricing)

// Create new pricing record
router.post('/', createDealerPricing)

// Update pricing record
router.patch('/:id', updateDealerPricing)

// Delete pricing record (admin only)
router.delete('/:id', deleteDealerPricing)

export default router
