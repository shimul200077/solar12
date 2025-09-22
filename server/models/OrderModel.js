import mongoose from 'mongoose'

const OrderSchema = mongoose.Schema({
    orderNumber: {
        type: String,
        required: true,
        unique: true
    },
    customer: {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ClientModel',
            required: false
        },
        name: String,
        email: String,
        phone: String,
        address: String,
        gstNumber: String
    },
    dealer: {
        dealerId: String,
        name: String,
        contact: String
    },
    items: [{
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        name: String,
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
    status: {
        type: String,
        enum: ['New', 'Confirmed', 'In Progress', 'Installation Scheduled', 'Installation In Progress', 'Completed', 'Cancelled'],
        default: 'New'
    },
    orderDate: {
        type: Date,
        default: new Date()
    },
    expectedDeliveryDate: Date,
    actualDeliveryDate: Date,
    installation: {
        scheduledDate: Date,
        actualDate: Date,
        teamAssigned: String,
        status: {
            type: String,
            enum: ['Not Scheduled', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'],
            default: 'Not Scheduled'
        },
        notes: String
    },
    quotationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quotation'
    },
    invoiceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InvoiceModel'
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Advance Paid', 'Fully Paid'],
        default: 'Pending'
    },
    notes: String,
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

OrderSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.orderNumber) {
        this.orderNumber = 'ORD-' + Date.now()
    }
    next()
})

const OrderModel = mongoose.model('Order', OrderSchema)
export default OrderModel
