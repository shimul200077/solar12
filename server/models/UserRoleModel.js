import mongoose from 'mongoose'

const UserRoleSchema = mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        enum: ['Admin', 'Manager', 'Accountant', 'Technician', 'Sales', 'Customer Service']
    },
    description: String,
    permissions: {
        dashboard: {
            view: { type: Boolean, default: false },
            export: { type: Boolean, default: false }
        },
        customers: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false }
        },
        products: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false }
        },
        quotations: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            send: { type: Boolean, default: false },
            approve: { type: Boolean, default: false }
        },
        orders: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            updateStatus: { type: Boolean, default: false }
        },
        invoices: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            send: { type: Boolean, default: false }
        },
        payments: {
            view: { type: Boolean, default: false },
            record: { type: Boolean, default: false },
            edit: { type: Boolean, default: false }
        },
        installations: {
            view: { type: Boolean, default: false },
            schedule: { type: Boolean, default: false },
            updateProgress: { type: Boolean, default: false },
            complete: { type: Boolean, default: false }
        },
        services: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            assign: { type: Boolean, default: false },
            resolve: { type: Boolean, default: false }
        },
        siteSurveys: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            generateQuotation: { type: Boolean, default: false }
        },
        expenses: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            approve: { type: Boolean, default: false }
        },
        reports: {
            view: { type: Boolean, default: false },
            export: { type: Boolean, default: false }
        },
        settings: {
            view: { type: Boolean, default: false },
            edit: { type: Boolean, default: false }
        },
        users: {
            view: { type: Boolean, default: false },
            create: { type: Boolean, default: false },
            edit: { type: Boolean, default: false },
            delete: { type: Boolean, default: false }
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: new Date()
    },
    updatedAt: {
        type: Date,
        default: new Date()
    }
})

UserRoleSchema.pre('save', function(next) {
    this.updatedAt = new Date()
    next()
})

const UserRoleModel = mongoose.model('UserRole', UserRoleSchema)
export default UserRoleModel
