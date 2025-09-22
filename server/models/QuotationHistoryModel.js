import mongoose from 'mongoose';

const quotationHistorySchema = new mongoose.Schema({
    quotationNo: {
        type: String,
        required: true,
        unique: true
    },
    customerName: {
        type: String,
        required: true
    },
    customerEmail: {
        type: String,
        required: true
    },
    customerPhone: {
        type: String,
        required: true
    },
    customerAddress: {
        type: String
    },
    date: {
        type: Date,
        default: Date.now
    },
    amount: {
        type: Number,
        required: true
    },
    systemCapacity: {
        type: String
    },
    status: {
        type: String,
        enum: ['draft', 'sent', 'failed', 'accepted', 'rejected'],
        default: 'draft'
    },
    sentVia: {
        type: String,
        enum: ['email', 'whatsapp', null],
        default: null
    },
    // Store complete quotation data for regenerating PDF
    quotationData: {
        type: Object,
        required: true
    },
    equipmentTotal: {
        type: Number,
        default: 0
    },
    servicesTotal: {
        type: Number,
        default: 0
    },
    subtotal: {
        type: Number,
        required: true
    },
    cgst: {
        type: Number,
        default: 0
    },
    sgst: {
        type: Number,
        default: 0
    },
    totalGst: {
        type: Number,
        default: 0
    },
    grandTotal: {
        type: Number,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update the updatedAt field before saving
quotationHistorySchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

const QuotationHistory = mongoose.model('QuotationHistory', quotationHistorySchema);

export default QuotationHistory;
