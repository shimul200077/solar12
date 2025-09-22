import mongoose from 'mongoose'

const SettingsSchema = mongoose.Schema({
    companyDetails: {
        businessName: String,
        legalName: String,
        address: String,
        city: String,
        state: String,
        pincode: String,
        country: {
            type: String,
            default: 'India'
        },
        phone: String,
        email: String,
        website: String,
        logo: String
    },
    taxDetails: {
        gstNumber: String,
        panNumber: String,
        tanNumber: String,
        cinNumber: String
    },
    bankDetails: {
        bankName: String,
        accountNumber: String,
        ifscCode: String,
        accountHolderName: String,
        branch: String
    },
    emailSettings: {
        smtpHost: String,
        smtpPort: Number,
        smtpUser: String,
        smtpPassword: String,
        fromEmail: String,
        fromName: String
    },
    whatsappSettings: {
        apiKey: String,
        phoneNumber: String,
        instanceId: String,
        webhookUrl: String
    },
    invoiceSettings: {
        invoicePrefix: {
            type: String,
            default: 'INV'
        },
        quotationPrefix: {
            type: String,
            default: 'QUO'
        },
        orderPrefix: {
            type: String,
            default: 'ORD'
        },
        paymentTerms: {
            type: String,
            default: '30 days'
        },
        defaultGstRate: {
            type: Number,
            default: 18
        },
        termsAndConditions: String,
        footerText: String
    },
    notificationSettings: {
        emailNotifications: {
            type: Boolean,
            default: true
        },
        whatsappNotifications: {
            type: Boolean,
            default: false
        },
        paymentReminders: {
            type: Boolean,
            default: true
        },
        reminderDays: {
            type: [Number],
            default: [7, 3, 1]
        }
    },
    systemSettings: {
        timezone: {
            type: String,
            default: 'Asia/Kolkata'
        },
        dateFormat: {
            type: String,
            default: 'DD/MM/YYYY'
        },
        currency: {
            type: String,
            default: 'INR'
        },
        currencySymbol: {
            type: String,
            default: '₹'
        }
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

SettingsSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    next()
})

const SettingsModel = mongoose.model('Settings', SettingsSchema)
export default SettingsModel
