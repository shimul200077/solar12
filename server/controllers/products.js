import ProductModel from '../models/ProductModel.js'

// Get all products
export const getProducts = async (req, res) => {
    try {
        const { category, isActive = true, page = 1, limit = 10 } = req.query
        
        let filter = {}
        if (category) filter.category = category
        if (isActive !== 'all') filter.isActive = isActive === 'true'

        const products = await ProductModel.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await ProductModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: products,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get product by ID
export const getProductById = async (req, res) => {
    try {
        const product = await ProductModel.findById(req.params.id)
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' })
        }
        res.status(200).json({ success: true, data: product })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new product
export const createProduct = async (req, res) => {
    try {
        console.log('Creating product with data:', req.body)
        
        // Validate required fields
        if (!req.body.name || !req.body.category) {
            return res.status(400).json({
                success: false,
                message: 'Product name and category are required'
            })
        }

        // Ensure pricing has basePrice
        if (!req.body.pricing || !req.body.pricing.basePrice) {
            return res.status(400).json({
                success: false,
                message: 'Base price is required'
            })
        }
        
        const productData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }
        
        const product = new ProductModel(productData)
        await product.save()
        
        console.log('Product created successfully:', product._id)
        
        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        })
    } catch (error) {
        console.error('Error creating product:', error)
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message)
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: validationErrors
            })
        }
        
        res.status(400).json({ 
            success: false, 
            message: error.message || 'Failed to create product'
        })
    }
}

// Update product
export const updateProduct = async (req, res) => {
    try {
        console.log('Updating product:', req.params.id, 'with data:', req.body)
        
        const product = await ProductModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' })
        }
        
        console.log('Product updated successfully:', product._id)
        
        res.status(200).json({
            success: true,
            message: 'Product updated successfully',
            data: product
        })
    } catch (error) {
        console.error('Error updating product:', error)
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message)
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: validationErrors
            })
        }
        
        res.status(400).json({ 
            success: false, 
            message: error.message || 'Failed to update product'
        })
    }
}

// Delete product (soft delete)
export const deleteProduct = async (req, res) => {
    try {
        const product = await ProductModel.findByIdAndUpdate(
            req.params.id,
            { isActive: false, updatedAt: new Date() },
            { new: true }
        )
        
        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get product categories
export const getProductCategories = async (req, res) => {
    try {
        const categories = await ProductModel.distinct('category')
        res.status(200).json({ success: true, data: categories })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
