import mongoose from 'mongoose'

const InvoiceSchema = mongoose.Schema({
    // Basic invoice info
    invoiceNumber: { type: String, required: true },
    date: { type: Date, default: Date.now },
    dueDate: Date,
    currency: { type: String, default: 'INR' },
    
    // Client information
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClientModel'
    },
    consignee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClientModel'
    },
    // Legacy flat client fields for backward compatibility (used by new UI simple save)
    // These ensure that name/phone/email/address show up when editing invoices created
    // without a linked ClientModel reference
    clientName: { type: String },
    clientEmail: { type: String },
    clientPhone: { type: String },
    clientAddress: { type: String },
    
    // Shipping details
    destination: String,
    ewayBillNo: String,
    deliveryNote: String,
    suppliersRef: String,
    buyersOrderNo: String,
    buyersOrderDate: String,
    despatchDocNo: String,
    deliveryNoteDate: String,
    despatchThrough: String,
    modeOfPayment: { type: String, default: 'AGAINST DELIVERY' },
    otherReference: String,
    receiverEmail: String,
    
    // Items with proper structure
    items: [{
        description: { type: String, required: true },
        hsn: String,
        quantity: { type: Number, default: 1 },
        rate: { type: Number, default: 0 },
        unit: { type: String, default: 'KW' },
        gst: { type: Number, default: 0 }
    }],
    
    // Financial calculations
    subtotal: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    
    // Bank details
    bankDetails: {
        bankName: String,
        accountNumber: String,
        ifscCode: String,
        accountHolderName: String
    },
    
    // Terms and notes
    terms: String,
    notes: String,
    
    // Status and tracking
    status: { type: String, default: 'draft' },
    type: String,
    invoiceType: { type: String, default: 'final' },
    
    // Legacy fields for backward compatibility
    rates: String,
    vat: Number,
    subTotal: Number,
    creator: [String],
    totalAmountReceived: Number,
    paymentRecords: [{
        amountPaid: Number,
        datePaid: Date,
        paymentMethod: String,
        note: String,
        paidBy: String
    }],
    
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
})

const InvoiceModel = mongoose.model('InvoiceModel', InvoiceSchema)
export default InvoiceModel