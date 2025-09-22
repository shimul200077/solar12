import mongoose from 'mongoose'

const ServiceSchema = mongoose.Schema({
    serviceNumber: {
        type: String,
        required: true,
        unique: true
    },
    serviceType: {
        type: String,
        enum: ['Warranty', 'AMC', 'Repair', 'Maintenance', 'Inspection'],
        required: true
    },
    customer: {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ClientModel'
        },
        name: String,
        phone: String,
        address: String
    },
    installationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Installation'
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    issueDescription: String,
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Medium'
    },
    status: {
        type: String,
        enum: ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed', 'Cancelled'],
        default: 'Open'
    },
    assignedTo: {
        name: String,
        phone: String,
        role: String
    },
    scheduledDate: Date,
    actualDate: Date,
    resolution: {
        description: String,
        partsReplaced: [String],
        timeSpent: Number,
        resolvedAt: Date,
        resolvedBy: String
    },
    amcDetails: {
        contractNumber: String,
        startDate: Date,
        endDate: Date,
        visitFrequency: String,
        nextVisitDate: Date,
        totalVisits: Number,
        completedVisits: Number
    },
    warrantyDetails: {
        warrantyType: String,
        validUntil: Date,
        coveredUnder: String
    },
    charges: {
        serviceCharge: Number,
        partsCharge: Number,
        totalCharge: Number,
        paymentStatus: {
            type: String,
            enum: ['Pending', 'Paid'],
            default: 'Pending'
        }
    },
    customerFeedback: {
        rating: Number,
        comments: String,
        submittedAt: Date
    },
    images: [String],
    documents: [String],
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

ServiceSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.serviceNumber) {
        this.serviceNumber = 'SRV-' + Date.now()
    }
    next()
})

const ServiceModel = mongoose.model('Service', ServiceSchema)
export default ServiceModel
