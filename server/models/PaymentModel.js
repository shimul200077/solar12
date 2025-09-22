import mongoose from 'mongoose'

const PaymentSchema = mongoose.Schema({
    paymentNumber: {
        type: String,
        required: true,
        unique: true
    },
    invoiceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InvoiceModel'
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    customer: {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ClientModel'
        },
        name: String,
        email: String,
        phone: String
    },
    amount: {
        type: Number,
        required: true
    },
    paymentMethod: {
        type: String,
        enum: ['Cash', 'Bank Transfer', 'Cheque', 'UPI', 'Credit Card', 'Debit Card', 'Online'],
        required: true
    },
    paymentType: {
        type: String,
        enum: ['Advance', 'Partial', 'Full', 'Refund'],
        default: 'Partial'
    },
    transactionId: String,
    chequeNumber: String,
    bankDetails: {
        bankName: String,
        accountNumber: String,
        ifscCode: String
    },
    paymentDate: {
        type: Date,
        default: new Date()
    },
    status: {
        type: String,
        enum: ['Pending', 'Received', 'Bounced', 'Cancelled'],
        default: 'Received'
    },
    notes: String,
    receiptGenerated: {
        type: Boolean,
        default: false
    },
    receiptNumber: String,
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

PaymentSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.paymentNumber) {
        this.paymentNumber = 'PAY-' + Date.now()
    }
    if (this.isNew && !this.receiptNumber) {
        this.receiptNumber = 'REC-' + Date.now()
    }
    next()
})

const PaymentModel = mongoose.model('Payment', PaymentSchema)
export default PaymentModel
