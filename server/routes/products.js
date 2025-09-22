import express from 'express'
import { 
    getProducts, 
    getProductById, 
    createProduct, 
    updateProduct, 
    deleteProduct, 
    getProductCategories 
} from '../controllers/products.js'
import { authenticateToken, optionalAuth } from '../middleware/authMiddleware.js'

const router = express.Router()

// Public routes (no auth required)
router.get('/', optionalAuth, getProducts)
router.get('/categories', getProductCategories)
router.get('/:id', optionalAuth, getProductById)

// Protected routes (temporarily using optionalAuth for testing)
router.post('/', optionalAuth, createProduct)
router.put('/:id', optionalAuth, updateProduct)
router.delete('/:id', optionalAuth, deleteProduct)

export default router
