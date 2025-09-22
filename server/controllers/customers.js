import ClientModel from '../models/ClientModel.js'
import OrderModel from '../models/OrderModel.js'
import QuotationModel from '../models/QuotationModel.js'
import InvoiceModel from '../models/InvoiceModel.js'
import PaymentModel from '../models/PaymentModel.js'
import ServiceModel from '../models/ServiceModel.js'

// Get all customers
export const getCustomers = async (req, res) => {
    try {
        const { search, page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query
        
        let filter = {}
        if (search) {
            filter = {
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { phone: { $regex: search, $options: 'i' } }
                ]
            }
        }

        const sortOptions = {}
        sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1

        const customers = await ClientModel.find(filter)
            .sort(sortOptions)
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await ClientModel.countDocuments(filter)

        // Get additional stats for each customer
        const customersWithStats = await Promise.all(
            customers.map(async (customer) => {
                const [orderCount, quotationCount, totalSpent, lastOrder] = await Promise.all([
                    OrderModel.countDocuments({ 'customer.customerId': customer._id }),
                    QuotationModel.countDocuments({ 'customer.customerId': customer._id }),
                    OrderModel.aggregate([
                        { $match: { 'customer.customerId': customer._id, paymentStatus: 'Fully Paid' } },
                        { $group: { _id: null, total: { $sum: '$pricing.grandTotal' } } }
                    ]),
                    OrderModel.findOne({ 'customer.customerId': customer._id })
                        .sort({ createdAt: -1 })
                        .select('createdAt status')
                ])

                return {
                    ...customer.toObject(),
                    stats: {
                        orderCount,
                        quotationCount,
                        totalSpent: totalSpent[0]?.total || 0,
                        lastOrderDate: lastOrder?.createdAt,
                        lastOrderStatus: lastOrder?.status
                    }
                }
            })
        )

        res.status(200).json({
            success: true,
            data: customersWithStats,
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

// Get customer by ID with complete history
export const getCustomerById = async (req, res) => {
    try {
        const customer = await ClientModel.findById(req.params.id)

        if (!customer) {
            return res.status(404).json({ success: false, message: 'Customer not found' })
        }

        // Get customer's complete history
        const [orders, quotations, invoices, payments, services] = await Promise.all([
            OrderModel.find({ 'customer.customerId': customer._id })
                .sort({ createdAt: -1 })
                .populate('quotationId', 'quotationNumber')
                .populate('invoiceId', 'invoiceNumber'),
            QuotationModel.find({ 'customer.customerId': customer._id })
                .sort({ createdAt: -1 }),
            InvoiceModel.find({ 'client.name': customer.name })
                .sort({ createdAt: -1 }),
            PaymentModel.find({ 'customer.customerId': customer._id })
                .sort({ createdAt: -1 })
                .populate('invoiceId', 'invoiceNumber'),
            ServiceModel.find({ 'customer.customerId': customer._id })
                .sort({ createdAt: -1 })
        ])

        // Calculate customer statistics
        const totalSpent = orders
            .filter(order => order.paymentStatus === 'Fully Paid')
            .reduce((sum, order) => sum + (order.pricing?.grandTotal || 0), 0)

        const totalPending = orders
            .filter(order => order.paymentStatus !== 'Fully Paid')
            .reduce((sum, order) => sum + (order.pricing?.grandTotal || 0), 0)

        const stats = {
            totalOrders: orders.length,
            totalQuotations: quotations.length,
            totalInvoices: invoices.length,
            totalPayments: payments.length,
            totalServices: services.length,
            totalSpent,
            totalPending,
            averageOrderValue: orders.length > 0 ? totalSpent / orders.length : 0,
            customerSince: customer.createdAt,
            lastActivity: Math.max(
                ...orders.map(o => new Date(o.createdAt).getTime()),
                ...quotations.map(q => new Date(q.createdAt).getTime()),
                new Date(customer.createdAt).getTime()
            )
        }

        res.status(200).json({
            success: true,
            data: {
                customer,
                history: {
                    orders,
                    quotations,
                    invoices,
                    payments,
                    services
                },
                stats
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new customer
export const createCustomer = async (req, res) => {
    try {
        const customerData = {
            ...req.body,
            userId: [req.user?.id || 'system']
        }

        // Check if customer already exists
        const existingCustomer = await ClientModel.findOne({
            $or: [
                { email: customerData.email },
                { phone: customerData.phone }
            ]
        })

        if (existingCustomer) {
            return res.status(400).json({
                success: false,
                message: 'Customer with this email or phone already exists'
            })
        }

        const customer = new ClientModel(customerData)
        await customer.save()
        
        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            data: customer
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update customer
export const updateCustomer = async (req, res) => {
    try {
        const customer = await ClientModel.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        )
        
        if (!customer) {
            return res.status(404).json({ success: false, message: 'Customer not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Customer updated successfully',
            data: customer
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Delete customer
export const deleteCustomer = async (req, res) => {
    try {
        // Check if customer has any orders or invoices
        const [orderCount, invoiceCount] = await Promise.all([
            OrderModel.countDocuments({ 'customer.customerId': req.params.id }),
            InvoiceModel.countDocuments({ 'client._id': req.params.id })
        ])

        if (orderCount > 0 || invoiceCount > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete customer with existing orders or invoices'
            })
        }

        const customer = await ClientModel.findByIdAndDelete(req.params.id)
        
        if (!customer) {
            return res.status(404).json({ success: false, message: 'Customer not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Customer deleted successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get customer statistics
export const getCustomerStatistics = async (req, res) => {
    try {
        const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        
        // Total customers
        const totalCustomers = await ClientModel.countDocuments()
        
        // New customers this month
        const newCustomersThisMonth = await ClientModel.countDocuments({
            createdAt: { $gte: currentMonth }
        })

        // Top customers by spending
        const topCustomers = await OrderModel.aggregate([
            {
                $match: { paymentStatus: 'Fully Paid' }
            },
            {
                $group: {
                    _id: '$customer.customerId',
                    customerName: { $first: '$customer.name' },
                    totalSpent: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { totalSpent: -1 } },
            { $limit: 10 }
        ])

        // Customer acquisition trend (last 6 months)
        const acquisitionTrend = await ClientModel.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1)
                    }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        res.status(200).json({
            success: true,
            data: {
                totalCustomers,
                newCustomersThisMonth,
                topCustomers,
                acquisitionTrend
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Search customers
export const searchCustomers = async (req, res) => {
    try {
        const { query, limit = 10 } = req.query
        
        if (!query) {
            return res.status(400).json({ success: false, message: 'Search query is required' })
        }

        const customers = await ClientModel.find({
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { email: { $regex: query, $options: 'i' } },
                { phone: { $regex: query, $options: 'i' } },
                { address: { $regex: query, $options: 'i' } }
            ]
        })
        .limit(limit * 1)
        .select('name email phone address')

        res.status(200).json({
            success: true,
            data: customers
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
