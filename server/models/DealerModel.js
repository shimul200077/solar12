import mongoose from 'mongoose'

const dealerSchema = mongoose.Schema({
    dealerCode: {
        type: String,
        required: true,
        unique: true
    },
    companyName: {
        type: String,
        required: true
    },
    contactPerson: {
        type: String,
        required: false
    },
    email: {
        type: String,
        required: false,
        lowercase: true
    },
    phone: {
        type: String,
        required: false
    },
    address: {
        type: String,
        required: false
    },
    city: {
        type: String,
        required: false
    },
    state: {
        type: String,
        required: false
    },
    pincode: {
        type: String,
        required: false
    },
    gstNumber: {
        type: String,
        required: false
    },
    panNumber: {
        type: String,
        required: false
    },
    dealerType: {
        type: String,
        enum: ['Supplier', 'Distributor', 'Manufacturer'],
        default: 'Supplier'
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive', 'Blocked'],
        default: 'Active'
    },
    creditLimit: {
        type: Number,
        default: 0
    },
    paymentTerms: {
        type: String,
        default: '30 days'
    },
    notes: {
        type: String,
        required: false
    },
    // Brand-wise offerings and pricing for this dealer
    brands: [{
        brand: { type: String, required: true },
        category: { type: String, required: false },
        item: { type: String, required: false },
        cost: { type: Number, required: false, default: 0 },
        unit: { type: String, required: false, default: 'unit' },
        currency: { type: String, required: false, default: 'INR' },
        notes: { type: String, required: false },
        status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
    }],
    createdBy: {
        type: String,
        default: 'system'
    }
}, {
    timestamps: true
})

// Index for faster searches
dealerSchema.index({ dealerCode: 1 })
dealerSchema.index({ companyName: 1 })
dealerSchema.index({ email: 1 })
dealerSchema.index({ status: 1 })

export default mongoose.model('Dealer', dealerSchema)
