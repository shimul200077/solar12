import DealerModel from '../models/DealerModel.js'
import DealerPricingModel from '../models/DealerPricingModel.js'
import OrderModel from '../models/OrderModel.js'
import QuotationModel from '../models/QuotationModel.js'

// Get all dealers
export const getDealers = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, status } = req.query
        
        let filter = {}


        if (search) {
            filter.$or = [
                { companyName: { $regex: search, $options: 'i' } },
                { contactPerson: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { dealerCode: { $regex: search, $options: 'i' } }
            ]
        }
        if (status) filter.status = status

        const dealers = await DealerModel.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await DealerModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: dealers,
            pagination: {
                current: parseInt(page),
                pages: Math.ceil(total / limit),
                total
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get dealer by ID
export const getDealerById = async (req, res) => {
    try {
        const dealer = await DealerModel.findById(req.params.id)
        
        if (!dealer) {
            return res.status(404).json({ success: false, message: 'Dealer not found' })
        }

        // Get dealer's order history
        const orders = await OrderModel.find({ 'dealer.email': dealer.email })
            .populate('customer', 'name email phone')
            .sort({ createdAt: -1 })
            .limit(10)

        // Get dealer's quotation history
        const quotations = await QuotationModel.find({ 'dealer.email': dealer.email })
            .populate('customer', 'name email phone')
            .sort({ createdAt: -1 })
            .limit(10)

        res.status(200).json({
            success: true,
            data: {
                dealer,
                recentOrders: orders,
                recentQuotations: quotations
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new dealer
export const createDealer = async (req, res) => {
    try {
        const dealerData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const dealer = new DealerModel(dealerData)
        await dealer.save()
        
        res.status(201).json({
            success: true,
            message: 'Dealer created successfully',
            data: dealer
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update dealer
export const updateDealer = async (req, res) => {
    try {
        const dealer = await DealerModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!dealer) {
            return res.status(404).json({ success: false, message: 'Dealer not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Dealer updated successfully',
            data: dealer
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Delete dealer
export const deleteDealer = async (req, res) => {
    try {
        const dealer = await DealerModel.findByIdAndDelete(req.params.id)
        
        if (!dealer) {
            return res.status(404).json({ success: false, message: 'Dealer not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Dealer deleted successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get dealer statistics
export const getDealerStats = async (req, res) => {
    try {
        const totalDealers = await DealerModel.countDocuments()
        const activeDealers = await DealerModel.countDocuments({ status: 'Active' })
        const supplierCount = await DealerModel.countDocuments({ dealerType: 'Supplier' })
        const distributorCount = await DealerModel.countDocuments({ dealerType: 'Distributor' })
        const manufacturerCount = await DealerModel.countDocuments({ dealerType: 'Manufacturer' })
        
        // Get total credit limit
        const creditStats = await DealerModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalCreditLimit: { $sum: '$creditLimit' },
                    avgCreditLimit: { $avg: '$creditLimit' }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    totalDealers,
                    activeDealers,
                    supplierCount,
                    distributorCount,
                    manufacturerCount,
                    totalCreditLimit: creditStats[0]?.totalCreditLimit || 0,
                    avgCreditLimit: Math.round(creditStats[0]?.avgCreditLimit || 0)
                }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get dealer pricing history
export const getDealerPricingHistory = async (req, res) => {
    try {
        const { dealerEmail } = req.params
        const { page = 1, limit = 10 } = req.query

        const history = await DealerPricingModel.find({ 'dealer.email': dealerEmail })
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await DealerPricingModel.countDocuments({ 'dealer.email': dealerEmail })

        res.status(200).json({
            success: true,
            data: history,
            pagination: {
                current: parseInt(page),
                pages: Math.ceil(total / limit),
                total
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Update dealer status
export const updateDealerStatus = async (req, res) => {
    try {
        const { status } = req.body
        
        const dealer = await DealerModel.findByIdAndUpdate(
            req.params.id,
            { status, updatedAt: new Date() },
            { new: true }
        )
        
        if (!dealer) {
            return res.status(404).json({ success: false, message: 'Dealer not found' })
        }
        
        res.status(200).json({
            success: true,
            message: `Dealer status updated to ${status}`,
            data: dealer
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}
