import SiteSurveyModel from '../models/SiteSurveyModel.js'
import ClientModel from '../models/ClientModel.js'
import QuotationModel from '../models/QuotationModel.js'

// Get all site surveys
export const getSiteSurveys = async (req, res) => {
    try {
        const { status, customer, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (status) filter.status = status
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (startDate && endDate) {
            filter.surveyDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const surveys = await SiteSurveyModel.find(filter)
            .populate('customer.customerId', 'name email phone')
            .populate('quotationId', 'quotationNumber status')
            .sort({ surveyDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await SiteSurveyModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: surveys,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get site survey by ID
export const getSiteSurveyById = async (req, res) => {
    try {
        const survey = await SiteSurveyModel.findById(req.params.id)
            .populate('customer.customerId')
            .populate('quotationId')

        if (!survey) {
            return res.status(404).json({ success: false, message: 'Site survey not found' })
        }
        res.status(200).json({ success: true, data: survey })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new site survey
export const createSiteSurvey = async (req, res) => {
    try {
        const surveyData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const survey = new SiteSurveyModel(surveyData)
        await survey.save()
        
        res.status(201).json({
            success: true,
            message: 'Site survey created successfully',
            data: survey
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update site survey
export const updateSiteSurvey = async (req, res) => {
    try {
        const survey = await SiteSurveyModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!survey) {
            return res.status(404).json({ success: false, message: 'Site survey not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Site survey updated successfully',
            data: survey
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Generate quotation from survey
export const generateQuotationFromSurvey = async (req, res) => {
    try {
        const survey = await SiteSurveyModel.findById(req.params.id)
            .populate('customer.customerId')

        if (!survey) {
            return res.status(404).json({ success: false, message: 'Site survey not found' })
        }

        if (survey.quotationGenerated) {
            return res.status(400).json({ 
                success: false, 
                message: 'Quotation already generated for this survey' 
            })
        }

        // Create quotation based on survey recommendations
        const quotationData = {
            customer: survey.customer,
            items: [{
                name: `${survey.recommendations.systemSize}kW Solar System`,
                description: `${survey.recommendations.panelType} panels with ${survey.recommendations.inverterType} inverter`,
                quantity: 1,
                unitPrice: survey.recommendations.systemSize * 50000, // ₹50k per kW
                hsn: '85414011',
                cgst: 9,
                sgst: 9,
                igst: 0
            }],
            termsAndConditions: 'Standard solar installation terms and conditions apply.',
            notes: `Generated from site survey ${survey.surveyNumber}. Estimated generation: ${survey.recommendations.estimatedGeneration}kWh/month`,
            validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
        }

        // Calculate pricing
        const amount = quotationData.items[0].quantity * quotationData.items[0].unitPrice
        const cgst = (amount * 9) / 100
        const sgst = (amount * 9) / 100
        
        quotationData.items[0].amount = amount
        quotationData.items[0].cgst = cgst
        quotationData.items[0].sgst = sgst
        quotationData.items[0].total = amount + cgst + sgst

        quotationData.pricing = {
            subTotal: amount,
            totalDiscount: 0,
            totalCGST: cgst,
            totalSGST: sgst,
            totalIGST: 0,
            totalGST: cgst + sgst,
            grandTotal: amount + cgst + sgst
        }

        const quotation = new QuotationModel(quotationData)
        await quotation.save()

        // Update survey
        survey.quotationGenerated = true
        survey.quotationId = quotation._id
        survey.status = 'Quotation Sent'
        await survey.save()

        res.status(201).json({
            success: true,
            message: 'Quotation generated successfully from site survey',
            data: { survey, quotation }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Upload survey images
export const uploadSurveyImages = async (req, res) => {
    try {
        const { images } = req.body // Array of image objects with category, url, description
        
        const survey = await SiteSurveyModel.findByIdAndUpdate(
            req.params.id,
            { $push: { images: { $each: images } } },
            { new: true }
        )
        
        if (!survey) {
            return res.status(404).json({ success: false, message: 'Site survey not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Images uploaded successfully',
            data: survey
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get survey statistics
export const getSurveyStatistics = async (req, res) => {
    try {
        const stats = await SiteSurveyModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ])

        const monthlyStats = await SiteSurveyModel.aggregate([
            {
                $match: {
                    surveyDate: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    completed: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0]
                        }
                    },
                    quotationGenerated: {
                        $sum: {
                            $cond: ['$quotationGenerated', 1, 0]
                        }
                    }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                statusWise: stats,
                monthly: monthlyStats[0] || { total: 0, completed: 0, quotationGenerated: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
