import mongoose from 'mongoose'

const ProductSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    description: String,
    category: {
        type: String,
        enum: ['Solar Panel', 'Inverter', 'Battery', 'Mounting Structure', 'Cables', 'Accessories', 'Service'],
        required: true
    },
    hsn: String,
    specifications: {
        wattage: Number,
        voltage: Number,
        capacity: String,
        efficiency: Number,
        warranty: String,
        dimensions: String,
        weight: Number
    },
    pricing: {
        basePrice: {
            type: Number,
            required: true
        },
        dealerPrice: Number,
        customerPrice: Number,
        gstRate: {
            type: Number,
            default: 18
        }
    },
    supplier: {
        name: String,
        contact: String,
        email: String
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdBy: String,
    createdAt: {
        type: Date,
        default: new Date()
    },
    updatedAt: {
        type: Date,
        default: new Date()
    }
})

ProductSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    next()
})

const ProductModel = mongoose.model('Product', ProductSchema)
export default ProductModel
