import OrderModel from '../models/OrderModel.js'
import InvoiceModel from '../models/InvoiceModel.js'
import QuotationModel from '../models/QuotationModel.js'
import PaymentModel from '../models/PaymentModel.js'
import InstallationModel from '../models/InstallationModel.js'
import ServiceModel from '../models/ServiceModel.js'
import ClientModel from '../models/ClientModel.js'
import ExpenseModel from '../models/ExpenseModel.js'
import mongoose from 'mongoose'

// Get Dashboard Overview
export const getDashboardOverview = async (req, res) => {
    try {
        const currentDate = new Date()
        const currentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
        const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
        const currentYear = new Date(currentDate.getFullYear(), 0, 1)

        // Orders Overview
        const totalOrders = await OrderModel.countDocuments()
        const monthlyOrders = await OrderModel.countDocuments({ 
            createdAt: { $gte: currentMonth } 
        })
        const pendingOrders = await OrderModel.countDocuments({ 
            status: { $in: ['New', 'Confirmed', 'In Progress'] } 
        })
        const completedOrders = await OrderModel.countDocuments({ 
            status: 'Completed' 
        })

        // Quotations Overview
        const totalQuotations = await QuotationModel.countDocuments()
        const monthlyQuotations = await QuotationModel.countDocuments({ 
            createdAt: { $gte: currentMonth } 
        })
        const pendingQuotations = await QuotationModel.countDocuments({ 
            status: { $in: ['Draft', 'Sent', 'Viewed'] } 
        })
        const acceptedQuotations = await QuotationModel.countDocuments({ 
            status: 'Accepted' 
        })

        // Invoices Overview
        const totalInvoices = await InvoiceModel.countDocuments()
        const monthlyInvoices = await InvoiceModel.countDocuments({ 
            createdAt: { $gte: currentMonth } 
        })
        const paidInvoices = await InvoiceModel.countDocuments({ 
            status: 'paid' 
        })
        const pendingInvoices = await InvoiceModel.countDocuments({ 
            status: { $in: ['pending', 'partial'] } 
        })

        // Revenue Overview
        const monthlyRevenue = await InvoiceModel.aggregate([
            { $match: { createdAt: { $gte: currentMonth }, status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ])

        const yearlyRevenue = await InvoiceModel.aggregate([
            { $match: { createdAt: { $gte: currentYear }, status: 'paid' } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ])

        const pendingRevenue = await InvoiceModel.aggregate([
            { $match: { status: { $in: ['pending', 'partial'] } } },
            { $group: { _id: null, total: { $sum: '$total' } } }
        ])

        // Installations Overview
        const totalInstallations = await InstallationModel.countDocuments()
        const scheduledInstallations = await InstallationModel.countDocuments({ 
            status: 'Scheduled' 
        })
        const inProgressInstallations = await InstallationModel.countDocuments({ 
            status: 'In Progress' 
        })
        const completedInstallations = await InstallationModel.countDocuments({ 
            status: 'Completed' 
        })

        // Customers Overview
        const totalCustomers = await ClientModel.countDocuments()
        const monthlyNewCustomers = await ClientModel.countDocuments({ 
            createdAt: { $gte: currentMonth } 
        })

        // Service Requests Overview
        const totalServiceRequests = await ServiceModel.countDocuments()
        const openServiceRequests = await ServiceModel.countDocuments({ 
            status: { $in: ['Open', 'Assigned', 'In Progress'] } 
        })

        // Recent Activities
        const recentOrders = await OrderModel.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('orderNumber customer.name status createdAt pricing.grandTotal')

        const recentQuotations = await QuotationModel.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('quotationNumber customer.name status createdAt pricing.grandTotal')

        const recentPayments = await PaymentModel.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('invoiceId', 'invoiceNumber')
            .select('paymentNumber amount paymentMethod status createdAt')

        // Monthly Revenue Trend (last 6 months)
        const monthlyTrend = await InvoiceModel.aggregate([
            {
                $match: {
                    createdAt: { 
                        $gte: new Date(currentDate.getFullYear(), currentDate.getMonth() - 5, 1) 
                    },
                    status: 'paid'
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    revenue: { $sum: '$total' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        // Expenses Overview
        const monthlyExpenses = await ExpenseModel.aggregate([
            { $match: { createdAt: { $gte: currentMonth }, status: 'Approved' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ])

        const yearlyExpenses = await ExpenseModel.aggregate([
            { $match: { createdAt: { $gte: currentYear }, status: 'Approved' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ])

        // Calculate Profit
        const monthlyProfit = (monthlyRevenue[0]?.total || 0) - (monthlyExpenses[0]?.total || 0)
        const yearlyProfit = (yearlyRevenue[0]?.total || 0) - (yearlyExpenses[0]?.total || 0)

        res.status(200).json({
            success: true,
            data: {
                overview: {
                    orders: {
                        total: totalOrders,
                        monthly: monthlyOrders,
                        pending: pendingOrders,
                        completed: completedOrders
                    },
                    quotations: {
                        total: totalQuotations,
                        monthly: monthlyQuotations,
                        pending: pendingQuotations,
                        accepted: acceptedQuotations
                    },
                    invoices: {
                        total: totalInvoices,
                        monthly: monthlyInvoices,
                        paid: paidInvoices,
                        pending: pendingInvoices
                    },
                    revenue: {
                        monthly: monthlyRevenue[0]?.total || 0,
                        yearly: yearlyRevenue[0]?.total || 0,
                        pending: pendingRevenue[0]?.total || 0
                    },
                    installations: {
                        total: totalInstallations,
                        scheduled: scheduledInstallations,
                        inProgress: inProgressInstallations,
                        completed: completedInstallations
                    },
                    customers: {
                        total: totalCustomers,
                        monthlyNew: monthlyNewCustomers
                    },
                    serviceRequests: {
                        total: totalServiceRequests,
                        open: openServiceRequests
                    },
                    expenses: {
                        monthly: monthlyExpenses[0]?.total || 0,
                        yearly: yearlyExpenses[0]?.total || 0
                    },
                    profit: {
                        monthly: monthlyProfit,
                        yearly: yearlyProfit
                    }
                },
                recentActivities: {
                    orders: recentOrders,
                    quotations: recentQuotations,
                    payments: recentPayments
                },
                trends: {
                    monthlyRevenue: monthlyTrend
                }
            }
        })

    } catch (error) {
        console.error('Dashboard overview error:', error)
        res.status(500).json({
            success: false,
            message: 'Error fetching dashboard data',
            error: error.message
        })
    }
}

// Get Sales Analytics
export const getSalesAnalytics = async (req, res) => {
    try {
        const { period = 'monthly', year = new Date().getFullYear() } = req.query

        let matchCondition = {
            createdAt: {
                $gte: new Date(year, 0, 1),
                $lt: new Date(parseInt(year) + 1, 0, 1)
            },
            status: 'paid'
        }

        let groupBy
        if (period === 'monthly') {
            groupBy = {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
            }
        } else if (period === 'quarterly') {
            groupBy = {
                year: { $year: '$createdAt' },
                quarter: {
                    $ceil: { $divide: [{ $month: '$createdAt' }, 3] }
                }
            }
        } else {
            groupBy = {
                year: { $year: '$createdAt' }
            }
        }

        const salesData = await InvoiceModel.aggregate([
            { $match: matchCondition },
            {
                $group: {
                    _id: groupBy,
                    revenue: { $sum: '$total' },
                    count: { $sum: 1 },
                    avgOrderValue: { $avg: '$total' }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.quarter': 1 } }
        ])

        // Customer-wise sales
        const customerSales = await InvoiceModel.aggregate([
            { $match: matchCondition },
            {
                $group: {
                    _id: '$client.name',
                    revenue: { $sum: '$total' },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { revenue: -1 } },
            { $limit: 10 }
        ])

        res.status(200).json({
            success: true,
            data: {
                salesTrend: salesData,
                topCustomers: customerSales
            }
        })

    } catch (error) {
        console.error('Sales analytics error:', error)
        res.status(500).json({
            success: false,
            message: 'Error fetching sales analytics',
            error: error.message
        })
    }
}
