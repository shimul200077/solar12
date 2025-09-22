import SettingsModel from '../models/SettingsModel.js'

// Get settings
export const getSettings = async (req, res) => {
    try {
        let settings = await SettingsModel.findOne()
        
        if (!settings) {
            // Create default settings if none exist
            settings = new SettingsModel({
                companyDetails: {
                    businessName: 'MxPower Solar Pvt. Ltd.',
                    address: 'Pune, Maharashtra',
                    country: 'India',
                    phone: '+91-9876543210',
                    email: 'info@mxpowersolar.in',
                    website: 'www.mxpowersolar.in'
                },
                invoiceSettings: {
                    invoicePrefix: 'INV',
                    quotationPrefix: 'QUO',
                    orderPrefix: 'ORD',
                    paymentTerms: '30 days',
                    defaultGstRate: 18,
                    termsAndConditions: 'All disputes are subject to Pune jurisdiction only.',
                    footerText: 'Thank you for your business!'
                },
                systemSettings: {
                    timezone: 'Asia/Kolkata',
                    dateFormat: 'DD/MM/YYYY',
                    currency: 'INR',
                    currencySymbol: '₹'
                },
                createdBy: 'system'
            })
            await settings.save()
        }

        res.status(200).json({
            success: true,
            data: settings
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Update settings
export const updateSettings = async (req, res) => {
    try {
        let settings = await SettingsModel.findOne()
        
        if (!settings) {
            settings = new SettingsModel({
                ...req.body,
                createdBy: req.user?.id || 'system'
            })
        } else {
            Object.assign(settings, req.body)
            settings.updatedAt = new Date()
        }

        await settings.save()
        
        res.status(200).json({
            success: true,
            message: 'Settings updated successfully',
            data: settings
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update company details
export const updateCompanyDetails = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    companyDetails: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Company details updated successfully',
            data: settings.companyDetails
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update tax details
export const updateTaxDetails = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    taxDetails: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Tax details updated successfully',
            data: settings.taxDetails
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update bank details
export const updateBankDetails = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    bankDetails: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Bank details updated successfully',
            data: settings.bankDetails
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update email settings
export const updateEmailSettings = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    emailSettings: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Email settings updated successfully',
            data: settings.emailSettings
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update WhatsApp settings
export const updateWhatsAppSettings = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    whatsappSettings: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'WhatsApp settings updated successfully',
            data: settings.whatsappSettings
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update invoice settings
export const updateInvoiceSettings = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    invoiceSettings: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Invoice settings updated successfully',
            data: settings.invoiceSettings
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update notification settings
export const updateNotificationSettings = async (req, res) => {
    try {
        const settings = await SettingsModel.findOneAndUpdate(
            {},
            { 
                $set: { 
                    notificationSettings: req.body,
                    updatedAt: new Date()
                }
            },
            { new: true, upsert: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Notification settings updated successfully',
            data: settings.notificationSettings
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}
