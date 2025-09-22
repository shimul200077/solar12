import OrderModel from '../models/OrderModel.js'
import ClientModel from '../models/ClientModel.js'
import ProductModel from '../models/ProductModel.js'
import QuotationModel from '../models/QuotationModel.js'

// Get all orders
export const getOrders = async (req, res) => {
    try {
        const { status, customer, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (status) filter.status = status
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (startDate && endDate) {
            filter.orderDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const orders = await OrderModel.find(filter)
            .populate('customer.customerId', 'name email phone')
            .populate('quotationId', 'quotationNumber')
            .populate('invoiceId', 'invoiceNumber')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await OrderModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: orders,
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

// Get order by ID
export const getOrderById = async (req, res) => {
    try {
        const order = await OrderModel.findById(req.params.id)
            .populate('customer.customerId')
            .populate('quotationId')
            .populate('invoiceId')
            .populate('items.productId')

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' })
        }
        res.status(200).json({ success: true, data: order })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new order
export const createOrder = async (req, res) => {
    try {
        const orderData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        // Calculate pricing
        let subTotal = 0
        let totalDiscount = 0
        let totalCGST = 0
        let totalSGST = 0
        let totalIGST = 0

        // Handle empty items array
        if (orderData.items && orderData.items.length > 0) {
            for (let item of orderData.items) {
                const amount = item.quantity * item.unitPrice
                const discount = (amount * (item.discount || 0)) / 100
                const taxableAmount = amount - discount
                
                item.amount = amount
                item.cgst = (taxableAmount * (item.cgst || 9)) / 100
                item.sgst = (taxableAmount * (item.sgst || 9)) / 100
                item.igst = (taxableAmount * (item.igst || 0)) / 100
                item.total = taxableAmount + item.cgst + item.sgst + item.igst

                subTotal += amount
                totalDiscount += discount
                totalCGST += item.cgst
                totalSGST += item.sgst
                totalIGST += item.igst
            }
        } else {
            // Initialize empty items array if not provided
            orderData.items = []
        }

        orderData.pricing = {
            subTotal,
            totalDiscount,
            totalCGST,
            totalSGST,
            totalIGST,
            totalGST: totalCGST + totalSGST + totalIGST,
            grandTotal: subTotal - totalDiscount + totalCGST + totalSGST + totalIGST
        }

        const order = new OrderModel(orderData)
        await order.save()
        
        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: order
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update order
export const updateOrder = async (req, res) => {
    try {
        const order = await OrderModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Order updated successfully',
            data: order
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update order status
export const updateOrderStatus = async (req, res) => {
    try {
        const { status, notes } = req.body
        
        const order = await OrderModel.findByIdAndUpdate(
            req.params.id,
            { 
                status, 
                notes: notes || order.notes,
                updatedAt: new Date() 
            },
            { new: true }
        )
        
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Order status updated successfully',
            data: order
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Schedule installation
export const scheduleInstallation = async (req, res) => {
    try {
        const { scheduledDate, teamAssigned, notes } = req.body
        
        const order = await OrderModel.findByIdAndUpdate(
            req.params.id,
            { 
                'installation.scheduledDate': scheduledDate,
                'installation.teamAssigned': teamAssigned,
                'installation.notes': notes,
                'installation.status': 'Scheduled',
                updatedAt: new Date() 
            },
            { new: true }
        )
        
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Installation scheduled successfully',
            data: order
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get order statistics
export const getOrderStatistics = async (req, res) => {
    try {
        const stats = await OrderModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalValue: { $sum: '$pricing.grandTotal' }
                }
            }
        ])

        const monthlyStats = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    count: { $sum: 1 },
                    totalValue: { $sum: '$pricing.grandTotal' }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                statusWise: stats,
                monthly: monthlyStats[0] || { count: 0, totalValue: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
