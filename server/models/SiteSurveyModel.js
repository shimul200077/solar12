import mongoose from 'mongoose'

const SiteSurveySchema = mongoose.Schema({
    surveyNumber: {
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
        phone: String,
        email: String
    },
    siteDetails: {
        address: String,
        coordinates: {
            latitude: Number,
            longitude: Number
        },
        propertyType: {
            type: String,
            enum: ['Residential', 'Commercial', 'Industrial']
        },
        roofDetails: {
            type: String,
            area: Number,
            material: String,
            age: Number,
            condition: String,
            tiltAngle: Number,
            orientation: String
        },
        shadingAnalysis: {
            morningShading: String,
            afternoonShading: String,
            seasonalShading: String,
            nearbyObstructions: String
        },
        electricalDetails: {
            mainPanelCapacity: Number,
            availableSpace: String,
            meteringType: String,
            gridConnection: String
        }
    },
    energyRequirements: {
        monthlyConsumption: Number,
        peakLoad: Number,
        loadPattern: String,
        backupRequirement: String
    },
    recommendations: {
        systemSize: Number,
        panelType: String,
        inverterType: String,
        batteryRequired: Boolean,
        estimatedGeneration: Number,
        estimatedSavings: Number
    },
    surveyedBy: {
        name: String,
        phone: String,
        designation: String
    },
    surveyDate: {
        type: Date,
        default: new Date()
    },
    status: {
        type: String,
        enum: ['Scheduled', 'Completed', 'Report Generated', 'Quotation Sent'],
        default: 'Scheduled'
    },
    images: [{
        category: String,
        url: String,
        description: String
    }],
    documents: [{
        type: String,
        url: String,
        description: String
    }],
    notes: String,
    followUpRequired: {
        type: Boolean,
        default: false
    },
    followUpDate: Date,
    quotationGenerated: {
        type: Boolean,
        default: false
    },
    quotationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quotation'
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

SiteSurveySchema.pre('save', function(next) {
    this.updatedAt = new Date()
    if (this.isNew && !this.surveyNumber) {
        this.surveyNumber = 'SURVEY-' + Date.now()
    }
    next()
})

const SiteSurveyModel = mongoose.model('SiteSurvey', SiteSurveySchema)
export default SiteSurveyModel
