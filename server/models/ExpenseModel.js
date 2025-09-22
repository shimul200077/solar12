import mongoose from 'mongoose'

const ExpenseSchema = mongoose.Schema({
    expenseNumber: {
        type: String,
        required: true,
        unique: true
    },
    category: {
        type: String,
        enum: ['Material', 'Labor', 'Transportation', 'Marketing', 'Office', 'Utilities', 'Equipment', 'Other'],
        required: true
    },
    subcategory: String,
    description: String,
    amount: {
        type: Number,
        required: true
    },
    gstAmount: Number,
    totalAmount: Number,
    paymentMethod: {
        type: String,
        enum: ['Cash', 'Bank Transfer', 'Cheque', 'UPI', 'Credit Card', 'Debit Card']
    },
    vendor: {
        name: String,
        contact: String,
        gstNumber: String
    },
    relatedTo: {
        type: String,
        enum: ['Order', 'Installation', 'General'],
        default: 'General'
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    installationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Installation'
    },
    expenseDate: {
        type: Date,
        default: new Date()
    },
    billNumber: String,
    billDate: Date,
    attachments: [String],
    status: {
        type: String,
        enum: ['Pending Approval', 'Approved', 'Paid', 'Rejected'],
        default: 'Pending Approval'
    },
    approvedBy: String,
    approvedAt: Date,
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

ExpenseSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.expenseNumber) {
        this.expenseNumber = 'EXP-' + Date.now()
    }
    if (this.gstAmount && this.amount) {
        this.totalAmount = this.amount + this.gstAmount
    }
    next()
})

const ExpenseModel = mongoose.model('Expense', ExpenseSchema)
export default ExpenseModel
