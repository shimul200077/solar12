import mongoose from 'mongoose'

const QuotationSchema = mongoose.Schema({
    quotationNumber: {
        type: String,
        required: true,
        unique: true
    },
    customer: {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ClientModel'
        },
        name: String,
        email: String,
        phone: String,
        address: String,
        gstNumber: String
    },
    items: [{
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        name: String,
        description: String,
        hsn: String,
        quantity: Number,
        unitPrice: Number,
        discount: {
            type: Number,
            default: 0
        },
        cgst: Number,
        sgst: Number,
        igst: Number,
        amount: Number,
        total: Number
    }],
    pricing: {
        subTotal: Number,
        totalDiscount: Number,
        totalCGST: Number,
        totalSGST: Number,
        totalIGST: Number,
        totalGST: Number,
        grandTotal: Number
    },
    validUntil: Date,
    status: {
        type: String,
        enum: ['Draft', 'Sent', 'Viewed', 'Accepted', 'Rejected', 'Expired'],
        default: 'Draft'
    },
    termsAndConditions: String,
    notes: String,
    sentVia: [{
        method: {
            type: String,
            enum: ['Email', 'WhatsApp', 'PDF Download']
        },
        sentAt: Date,
        recipient: String
    }],
    viewedAt: Date,
    acceptedAt: Date,
    rejectedAt: Date,
    rejectionReason: String,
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

QuotationSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.quotationNumber) {
        this.quotationNumber = 'QUO-' + Date.now()
    }
    next()
})

const QuotationModel = mongoose.model('Quotation', QuotationSchema)
export default QuotationModel
