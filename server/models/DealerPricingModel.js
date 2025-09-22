import mongoose from 'mongoose'

const dealerPricingSchema = mongoose.Schema({
    dealerId: {
        type: String,
        required: true
    },
    dealerName: {
        type: String,
        required: true
    },
    solarInstallationId: {
        type: String,
        required: true
    },
    realRates: {
        panelCost: { type: Number, required: true },
        inverterCost: { type: Number, required: true },
        batteryCost: { type: Number, required: true },
        installationCost: { type: Number, required: true },
        maintenanceCost: { type: Number, required: true },
        totalRealCost: { type: Number, required: true }
    },
    dealerRates: {
        panelCost: { type: Number, required: true },
        inverterCost: { type: Number, required: true },
        batteryCost: { type: Number, required: true },
        installationCost: { type: Number, required: true },
        maintenanceCost: { type: Number, required: true },
        totalDealerCost: { type: Number, required: true }
    },
    profitMargin: {
        amount: { type: Number, required: true },
        percentage: { type: Number, required: true }
    },
    installationDetails: {
        panelWattage: { type: Number, required: true },
        numberOfPanels: { type: Number, required: true },
        inverterCapacity: { type: Number, required: true },
        batteryCapacity: { type: Number, required: true },
        estimatedGeneration: { type: String, required: true }
    },
    dates: {
        quotationDate: { type: Date, default: Date.now, immutable: true },
        installationDate: { type: Date, required: true, immutable: true },
        warrantyEndDate: { type: Date, required: true, immutable: true },
        lastModified: { type: Date, default: Date.now }
    },
    status: {
        type: String,
        enum: ['Quoted', 'Approved', 'In Progress', 'Completed', 'Cancelled'],
        default: 'Quoted'
    },
    customerInfo: {
        name: { type: String, required: true },
        address: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String, required: true }
    },
    permissions: {
        dealerCanModifyRates: { type: Boolean, default: true },
        dealerCanModifyDates: { type: Boolean, default: false },
        dealerCanViewRealRates: { type: Boolean, default: false }
    },
    creator: {
        type: String,
        required: true
    }
}, {
    timestamps: true
})

// Middleware to prevent dealers from modifying dates
dealerPricingSchema.pre('save', function(next) {
    if (this.isModified('dates.quotationDate') || 
        this.isModified('dates.installationDate') || 
        this.isModified('dates.warrantyEndDate')) {
        const error = new Error('Dates cannot be modified by dealers');
        error.status = 403;
        return next(error);
    }
    next();
});

// Calculate profit margin automatically
dealerPricingSchema.pre('save', function(next) {
    if (this.isModified('realRates') || this.isModified('dealerRates')) {
        const profitAmount = this.dealerRates.totalDealerCost - this.realRates.totalRealCost;
        const profitPercentage = (profitAmount / this.realRates.totalRealCost) * 100;
        
        this.profitMargin = {
            amount: profitAmount,
            percentage: Math.round(profitPercentage * 100) / 100
        };
    }
    next();
});

export default mongoose.model('DealerPricing', dealerPricingSchema)
