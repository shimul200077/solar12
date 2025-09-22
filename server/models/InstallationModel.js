import mongoose from 'mongoose'

const InstallationSchema = mongoose.Schema({
    installationNumber: {
        type: String,
        required: true,
        unique: true
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true
    },
    customer: {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'ClientModel'
        },
        name: String,
        address: String,
        phone: String
    },
    siteDetails: {
        address: String,
        coordinates: {
            latitude: Number,
            longitude: Number
        },
        roofType: String,
        roofArea: Number,
        shadingIssues: String,
        electricalDetails: String
    },
    team: [{
        name: String,
        role: {
            type: String,
            enum: ['Lead Technician', 'Technician', 'Helper', 'Supervisor']
        },
        phone: String
    }],
    scheduledDate: Date,
    actualStartDate: Date,
    actualEndDate: Date,
    status: {
        type: String,
        enum: ['Scheduled', 'In Progress', 'Completed', 'On Hold', 'Cancelled'],
        default: 'Scheduled'
    },
    progress: [{
        step: String,
        status: {
            type: String,
            enum: ['Pending', 'In Progress', 'Completed']
        },
        completedAt: Date,
        notes: String,
        images: [String]
    }],
    materials: [{
        item: String,
        quantityRequired: Number,
        quantityUsed: Number,
        notes: String
    }],
    qualityChecks: [{
        checkPoint: String,
        status: {
            type: String,
            enum: ['Pass', 'Fail', 'Pending']
        },
        checkedBy: String,
        checkedAt: Date,
        notes: String
    }],
    completionCertificate: {
        generated: {
            type: Boolean,
            default: false
        },
        generatedAt: Date,
        certificateNumber: String
    },
    warranty: {
        startDate: Date,
        endDate: Date,
        terms: String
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

InstallationSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.installationNumber) {
        this.installationNumber = 'INST-' + Date.now()
    }
    next()
})

const InstallationModel = mongoose.model('Installation', InstallationSchema)
export default InstallationModel
