import OrderModel from '../models/OrderModel.js'
import InvoiceModel from '../models/InvoiceModel.js'
import QuotationModel from '../models/QuotationModel.js'
import PaymentModel from '../models/PaymentModel.js'
import ClientModel from '../models/ClientModel.js'
import ExpenseModel from '../models/ExpenseModel.js'
import InstallationModel from '../models/InstallationModel.js'
import ServiceModel from '../models/ServiceModel.js'
import nodemailer from 'nodemailer'
import ExcelJS from 'exceljs'
import puppeteer from 'puppeteer'
import axios from 'axios'

// Sales Report
export const getSalesReport = async (req, res) => {
    try {
        const { startDate, endDate, groupBy = 'month', customerId, productCategory } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                createdAt: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                }
            }
        }

        let matchCondition = { ...dateFilter, paymentStatus: 'Fully Paid' }
        if (customerId) matchCondition['customer.customerId'] = customerId

        let groupByField
        switch (groupBy) {
            case 'day':
                groupByField = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    day: { $dayOfMonth: '$createdAt' }
                }
                break
            case 'week':
                groupByField = {
                    year: { $year: '$createdAt' },
                    week: { $week: '$createdAt' }
                }
                break
            case 'quarter':
                groupByField = {
                    year: { $year: '$createdAt' },
                    quarter: { $ceil: { $divide: [{ $month: '$createdAt' }, 3] } }
                }
                break
            case 'year':
                groupByField = { year: { $year: '$createdAt' } }
                break
            default: // month
                groupByField = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' }
                }
        }

        const salesData = await OrderModel.aggregate([
            { $match: matchCondition },
            {
                $group: {
                    _id: groupByField,
                    totalRevenue: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 },
                    averageOrderValue: { $avg: '$pricing.grandTotal' }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1, '_id.quarter': 1 } }
        ])

        // Customer-wise sales
        const customerSales = await OrderModel.aggregate([
            { $match: matchCondition },
            {
                $group: {
                    _id: '$customer.customerId',
                    customerName: { $first: '$customer.name' },
                    totalRevenue: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: 20 }
        ])

        // Product-wise sales (from order items)
        const productSales = await OrderModel.aggregate([
            { $match: matchCondition },
            { $unwind: '$items' },
            {
                $group: {
                    _id: '$items.name',
                    totalQuantity: { $sum: '$items.quantity' },
                    totalRevenue: { $sum: '$items.total' },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: 20 }
        ])

        res.status(200).json({
            success: true,
            data: {
                salesTrend: salesData,
                customerWise: customerSales,
                productWise: productSales,
                summary: {
                    totalRevenue: salesData.reduce((sum, item) => sum + item.totalRevenue, 0),
                    totalOrders: salesData.reduce((sum, item) => sum + item.orderCount, 0),
                    averageOrderValue: salesData.length > 0 ? 
                        salesData.reduce((sum, item) => sum + item.averageOrderValue, 0) / salesData.length : 0
                }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Customer Report
export const getCustomerReport = async (req, res) => {
    try {
        const { startDate, endDate, customerId } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                createdAt: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                }
            }
        }

        let customerFilter = {}
        if (customerId) customerFilter = { _id: customerId }

        // Customer acquisition data
        const customerAcquisition = await ClientModel.aggregate([
            { $match: { ...customerFilter, ...dateFilter } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    newCustomers: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        // Customer lifetime value
        const customerLTV = await OrderModel.aggregate([
            { $match: { paymentStatus: 'Fully Paid' } },
            {
                $group: {
                    _id: '$customer.customerId',
                    customerName: { $first: '$customer.name' },
                    totalSpent: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 },
                    firstOrder: { $min: '$createdAt' },
                    lastOrder: { $max: '$createdAt' }
                }
            },
            {
                $addFields: {
                    customerLifespan: {
                        $divide: [
                            { $subtract: ['$lastOrder', '$firstOrder'] },
                            1000 * 60 * 60 * 24 // Convert to days
                        ]
                    },
                    averageOrderValue: { $divide: ['$totalSpent', '$orderCount'] }
                }
            },
            { $sort: { totalSpent: -1 } },
            { $limit: 50 }
        ])

        // Customer retention analysis
        const retentionAnalysis = await OrderModel.aggregate([
            {
                $group: {
                    _id: '$customer.customerId',
                    orderCount: { $sum: 1 },
                    firstOrder: { $min: '$createdAt' },
                    lastOrder: { $max: '$createdAt' }
                }
            },
            {
                $group: {
                    _id: '$orderCount',
                    customerCount: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ])

        res.status(200).json({
            success: true,
            data: {
                acquisition: customerAcquisition,
                lifetimeValue: customerLTV,
                retention: retentionAnalysis
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Financial Report
export const getFinancialReport = async (req, res) => {
    try {
        const { startDate, endDate, groupBy = 'month' } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        let groupByField
        switch (groupBy) {
            case 'day':
                groupByField = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' },
                    day: { $dayOfMonth: '$createdAt' }
                }
                break
            case 'quarter':
                groupByField = {
                    year: { $year: '$createdAt' },
                    quarter: { $ceil: { $divide: [{ $month: '$createdAt' }, 3] } }
                }
                break
            case 'year':
                groupByField = { year: { $year: '$createdAt' } }
                break
            default: // month
                groupByField = {
                    year: { $year: '$createdAt' },
                    month: { $month: '$createdAt' }
                }
        }

        // Revenue data
        const revenueData = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: dateFilter,
                    paymentStatus: 'Fully Paid'
                }
            },
            {
                $group: {
                    _id: groupByField,
                    revenue: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.quarter': 1 } }
        ])

        // Expense data
        const expenseData = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: dateFilter,
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: groupByField,
                    expenses: { $sum: '$totalAmount' },
                    expenseCount: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.quarter': 1 } }
        ])

        // Payment collection data
        const paymentData = await PaymentModel.aggregate([
            {
                $match: {
                    paymentDate: dateFilter,
                    status: 'Received'
                }
            },
            {
                $group: {
                    _id: groupByField,
                    paymentsReceived: { $sum: '$amount' },
                    paymentCount: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.quarter': 1 } }
        ])

        // Outstanding payments
        const outstandingPayments = await InvoiceModel.aggregate([
            {
                $match: {
                    status: { $in: ['pending', 'partial'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalOutstanding: { 
                        $sum: { 
                            $subtract: ['$total', { $ifNull: ['$totalAmountReceived', 0] }] 
                        } 
                    },
                    invoiceCount: { $sum: 1 }
                }
            }
        ])

        // Profit calculation
        const profitData = revenueData.map(revenue => {
            const expense = expenseData.find(exp => 
                JSON.stringify(exp._id) === JSON.stringify(revenue._id)
            )
            return {
                period: revenue._id,
                revenue: revenue.revenue,
                expenses: expense?.expenses || 0,
                profit: revenue.revenue - (expense?.expenses || 0),
                profitMargin: revenue.revenue > 0 ? 
                    ((revenue.revenue - (expense?.expenses || 0)) / revenue.revenue * 100).toFixed(2) : 0
            }
        })

        res.status(200).json({
            success: true,
            data: {
                revenue: revenueData,
                expenses: expenseData,
                payments: paymentData,
                profit: profitData,
                outstanding: outstandingPayments[0] || { totalOutstanding: 0, invoiceCount: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Installation Report
export const getInstallationReport = async (req, res) => {
    try {
        const { startDate, endDate, status } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                scheduledDate: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                }
            }
        }

        let statusFilter = {}
        if (status) statusFilter.status = status

        // Installation statistics
        const installationStats = await InstallationModel.aggregate([
            { $match: { ...dateFilter, ...statusFilter } },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ])

        // Monthly installation trend
        const installationTrend = await InstallationModel.aggregate([
            { $match: dateFilter },
            {
                $group: {
                    _id: {
                        year: { $year: '$scheduledDate' },
                        month: { $month: '$scheduledDate' }
                    },
                    scheduled: { $sum: 1 },
                    completed: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0]
                        }
                    }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        // Team performance
        const teamPerformance = await InstallationModel.aggregate([
            { $match: { ...dateFilter, status: 'Completed' } },
            { $unwind: '$team' },
            {
                $group: {
                    _id: '$team.name',
                    completedInstallations: { $sum: 1 },
                    role: { $first: '$team.role' }
                }
            },
            { $sort: { completedInstallations: -1 } }
        ])

        res.status(200).json({
            success: true,
            data: {
                statistics: installationStats,
                trend: installationTrend,
                teamPerformance
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Service Report
export const getServiceReport = async (req, res) => {
    try {
        const { startDate, endDate, serviceType, status } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                createdAt: {
                    $gte: new Date(startDate),
                    $lte: new Date(endDate)
                }
            }
        }

        let filter = { ...dateFilter }
        if (serviceType) filter.serviceType = serviceType
        if (status) filter.status = status

        // Service statistics
        const serviceStats = await ServiceModel.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: {
                        type: '$serviceType',
                        status: '$status'
                    },
                    count: { $sum: 1 }
                }
            }
        ])

        // Resolution time analysis
        const resolutionTime = await ServiceModel.aggregate([
            {
                $match: {
                    ...dateFilter,
                    status: 'Resolved',
                    'resolution.resolvedAt': { $exists: true }
                }
            },
            {
                $addFields: {
                    resolutionDays: {
                        $divide: [
                            { $subtract: ['$resolution.resolvedAt', '$createdAt'] },
                            1000 * 60 * 60 * 24
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: '$serviceType',
                    averageResolutionDays: { $avg: '$resolutionDays' },
                    minResolutionDays: { $min: '$resolutionDays' },
                    maxResolutionDays: { $max: '$resolutionDays' },
                    serviceCount: { $sum: 1 }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                statistics: serviceStats,
                resolutionTime
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// CA Report - Comprehensive Financial Report for Chartered Accountant
export const getCAReport = async (req, res) => {
    // Skip auth check for this endpoint
    console.log('CA Report request received:', req.query)
    try {
        const { startDate, endDate, dateFilter = 'month' } = req.query
        
        let dateRange = {}
        const currentDate = new Date()
        
        // Set date range based on filter
        if (dateFilter === 'week') {
            const weekStart = new Date(currentDate.setDate(currentDate.getDate() - currentDate.getDay()))
            const weekEnd = new Date(weekStart)
            weekEnd.setDate(weekStart.getDate() + 6)
            dateRange = { $gte: weekStart, $lte: weekEnd }
        } else if (dateFilter === 'month') {
            const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
            const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
            dateRange = { $gte: monthStart, $lte: monthEnd }
        } else if (dateFilter === 'year') {
            const yearStart = new Date(currentDate.getFullYear(), 0, 1)
            const yearEnd = new Date(currentDate.getFullYear(), 11, 31)
            dateRange = { $gte: yearStart, $lte: yearEnd }
        } else if (dateFilter === 'custom' && startDate && endDate) {
            dateRange = { $gte: new Date(startDate), $lte: new Date(endDate) }
        }

        // 1. Revenue Analysis from Orders
        const revenueAnalysis = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: dateRange,
                    paymentStatus: { $in: ['Fully Paid', 'Partially Paid'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$pricing.grandTotal' },
                    totalOrders: { $sum: 1 },
                    totalTaxableAmount: { $sum: '$pricing.subtotal' },
                    totalGST: { $sum: { $add: ['$pricing.cgst', '$pricing.sgst', '$pricing.igst'] } },
                    totalCGST: { $sum: '$pricing.cgst' },
                    totalSGST: { $sum: '$pricing.sgst' },
                    totalIGST: { $sum: '$pricing.igst' }
                }
            }
        ])

        // 2. Expense Analysis
        const expenseAnalysis = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: dateRange,
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: null,
                    totalExpenses: { $sum: '$totalAmount' },
                    totalExpenseCount: { $sum: 1 }
                }
            }
        ])

        // 3. Payment Analysis
        const paymentAnalysis = await PaymentModel.aggregate([
            {
                $match: {
                    paymentDate: dateRange,
                    status: 'Received'
                }
            },
            {
                $group: {
                    _id: null,
                    totalPaymentsReceived: { $sum: '$amount' },
                    paymentCount: { $sum: 1 }
                }
            }
        ])

        // 4. Outstanding Payments
        const outstandingPayments = await InvoiceModel.aggregate([
            {
                $match: {
                    status: { $in: ['pending', 'partial'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalOutstanding: { 
                        $sum: { 
                            $subtract: ['$total', { $ifNull: ['$totalAmountReceived', 0] }] 
                        } 
                    },
                    outstandingCount: { $sum: 1 }
                }
            }
        ])

        // 5. Detailed Invoice Data for CA
        const detailedInvoices = await InvoiceModel.find({
            createdAt: dateRange
        })
        .populate('client', 'name email phone address gstin')
        .select('invoiceNumber date client items subtotal cgst sgst igst total status modeOfPayment destination ewayBillNo buyersOrderNo notes createdAt')
        .sort({ createdAt: -1 })

        // 6. Detailed Expense Data for CA
        const detailedExpenses = await ExpenseModel.find({
            expenseDate: dateRange
        })
        .select('expenseNumber description category amount gstAmount totalAmount expenseDate vendor status approvedBy')
        .sort({ expenseDate: -1 })

        // 5. Monthly GST Data
        const monthlyGSTData = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: dateRange,
                    paymentStatus: { $in: ['Fully Paid', 'Partially Paid'] }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    cgst: { $sum: '$pricing.cgst' },
                    sgst: { $sum: '$pricing.sgst' },
                    igst: { $sum: '$pricing.igst' },
                    totalRevenue: { $sum: '$pricing.grandTotal' }
                }
            },
            {
                $addFields: {
                    monthName: {
                        $let: {
                            vars: {
                                monthsInString: ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                            },
                            in: { $arrayElemAt: ['$$monthsInString', '$_id.month'] }
                        }
                    }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        // 6. Cash Flow Analysis
        const cashFlowData = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: dateRange
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    inflow: { 
                        $sum: {
                            $cond: [
                                { $in: ['$paymentStatus', ['Fully Paid', 'Partially Paid']] },
                                '$pricing.grandTotal',
                                0
                            ]
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: 'expenses',
                    let: { year: '$_id.year', month: '$_id.month' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: [{ $year: '$expenseDate' }, '$$year'] },
                                        { $eq: [{ $month: '$expenseDate' }, '$$month'] },
                                        { $eq: ['$status', 'Approved'] }
                                    ]
                                }
                            }
                        },
                        {
                            $group: {
                                _id: null,
                                totalExpenses: { $sum: '$totalAmount' }
                            }
                        }
                    ],
                    as: 'expenses'
                }
            },
            {
                $addFields: {
                    outflow: { $ifNull: [{ $arrayElemAt: ['$expenses.totalExpenses', 0] }, 0] },
                    monthName: {
                        $let: {
                            vars: {
                                monthsInString: ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                            },
                            in: { $arrayElemAt: ['$$monthsInString', '$_id.month'] }
                        }
                    }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        // 7. Invoice Details
        const invoiceDetails = await InvoiceModel.find({
            createdAt: dateRange
        })
        .populate('customerId', 'name')
        .select('invoiceNumber customerId total gstAmount status totalAmountReceived')
        .limit(50)
        .sort({ createdAt: -1 })

        // 8. Expense Details by Category
        const expenseDetails = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: dateRange,
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: '$category',
                    amount: { $sum: '$amount' },
                    gst: { $sum: '$gstAmount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { amount: -1 } }
        ])

        // 9. Profit & Loss Calculation
        const revenue = revenueAnalysis[0]?.totalRevenue || 0
        const expenses = expenseAnalysis[0]?.totalExpenses || 0
        const netProfit = revenue - expenses

        const profitLossData = [
            { category: 'Revenue', amount: revenue },
            { category: 'Direct Costs', amount: -(expenses * 0.6) }, // Assuming 60% are direct costs
            { category: 'Operating Expenses', amount: -(expenses * 0.4) }, // Assuming 40% are operating expenses
            { category: 'Net Profit', amount: netProfit }
        ]

        // 10. Balance Sheet (simplified)
        const totalReceivables = outstandingPayments[0]?.totalOutstanding || 0
        const balanceSheetData = [
            { item: 'Cash & Bank', amount: paymentAnalysis[0]?.totalPaymentsReceived || 0 },
            { item: 'Accounts Receivable', amount: totalReceivables },
            { item: 'Current Assets', amount: (paymentAnalysis[0]?.totalPaymentsReceived || 0) + totalReceivables }
        ]

        // Prepare response data
        const summary = {
            totalRevenue: revenue,
            totalExpenses: expenses,
            netProfit: netProfit,
            totalGST: revenueAnalysis[0]?.totalGST || 0,
            totalTDS: 0, // TDS calculation can be added based on your business logic
            pendingPayments: totalReceivables,
            totalPaymentsReceived: paymentAnalysis[0]?.totalPaymentsReceived || 0,
            totalInvoices: detailedInvoices.length
        }

        res.status(200).json({
            success: true,
            data: {
                summary,
                profitLoss: profitLossData,
                balanceSheet: balanceSheetData,
                gstData: monthlyGSTData.map(item => ({
                    month: item.monthName,
                    cgst: item.cgst,
                    sgst: item.sgst,
                    igst: item.igst
                })),
                tdsData: [
                    { section: '194C', amount: 0 }, // Add TDS calculation logic
                    { section: '194J', amount: 0 },
                    { section: '194I', amount: 0 }
                ],
                cashFlow: cashFlowData.map(item => ({
                    month: item.monthName,
                    inflow: item.inflow,
                    outflow: item.outflow
                })),
                invoices: detailedInvoices.map(invoice => ({
                    invoiceNumber: invoice.invoiceNumber,
                    date: invoice.date,
                    customerName: invoice.client?.name || 'Unknown',
                    customerEmail: invoice.client?.email || '',
                    customerPhone: invoice.client?.phone || '',
                    customerAddress: invoice.client?.address || '',
                    customerGSTIN: invoice.client?.gstin || '',
                    items: invoice.items || [],
                    subtotal: invoice.subtotal || 0,
                    cgst: invoice.cgst || 0,
                    sgst: invoice.sgst || 0,
                    igst: invoice.igst || 0,
                    total: invoice.total || 0,
                    status: invoice.status || 'draft',
                    modeOfPayment: invoice.modeOfPayment || '',
                    destination: invoice.destination || '',
                    ewayBillNo: invoice.ewayBillNo || '',
                    buyersOrderNo: invoice.buyersOrderNo || '',
                    notes: invoice.notes || '',
                    createdAt: invoice.createdAt
                })),
                expenses: expenseDetails.map(expense => ({
                    category: expense._id,
                    amount: expense.amount,
                    gst: expense.gst
                })),
                detailedExpenses: detailedExpenses.map(expense => ({
                    expenseNumber: expense.expenseNumber,
                    description: expense.description,
                    category: expense.category,
                    amount: expense.amount,
                    gstAmount: expense.gstAmount,
                    totalAmount: expense.totalAmount,
                    expenseDate: expense.expenseDate,
                    vendor: expense.vendor,
                    status: expense.status,
                    approvedBy: expense.approvedBy
                }))
            }
        })
    } catch (error) {
        console.error('CA Report Error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// Export CA Report in different formats
export const exportCAReport = async (req, res) => {
    try {
        const { format = 'pdf', dateFilter = 'month', startDate, endDate } = req.query
        
        // Get CA report data
        const reportReq = { query: { dateFilter, startDate, endDate } }
        const reportRes = {
            status: (code) => ({ json: (data) => ({ statusCode: code, data }) }),
            json: (data) => data
        }
        
        // Get report data by calling getCAReport internally
        let reportData
        try {
            await new Promise((resolve, reject) => {
                const mockRes = {
                    status: (code) => ({
                        json: (data) => {
                            if (code === 200) {
                                reportData = data.data
                                resolve()
                            } else {
                                reject(new Error(data.message))
                            }
                        }
                    })
                }
                getCAReport(reportReq, mockRes)
            })
        } catch (error) {
            return res.status(500).json({ success: false, message: 'Failed to generate report data' })
        }
        
        if (format === 'pdf') {
            // Generate PDF
            const launchOptions = { headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] }
            // Prefer system Chrome on macOS if available or CHROMIUM_PATH is set
            try {
                if (process.platform === 'darwin') {
                    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
                    launchOptions.executablePath = process.env.CHROMIUM_PATH || macChrome
                } else if (process.env.CHROMIUM_PATH) {
                    launchOptions.executablePath = process.env.CHROMIUM_PATH
                }
            } catch (_) { /* ignore */ }

            const browser = await puppeteer.launch(launchOptions)
            const page = await browser.newPage()

            const htmlContent = generateCAReportHTML(reportData)
            await page.setContent(htmlContent, { waitUntil: 'networkidle0' })

            const pdfBuffer = await page.pdf({
                format: 'A4',
                printBackground: true,
                margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
            })

            await browser.close()

            if (!pdfBuffer || pdfBuffer.length < 1000) {
                return res.status(500).json({ success: false, message: 'Failed to generate a valid PDF (empty content).' })
            }

            res.setHeader('Content-Type', 'application/pdf')
            res.setHeader('Content-Disposition', `attachment; filename="CA-Report-${new Date().toISOString().split('T')[0]}.pdf"`)
            res.send(pdfBuffer)
            
        } else if (format === 'xlsx') {
            // Generate Excel
            const workbook = new ExcelJS.Workbook()
            
            // Summary Sheet
            const summarySheet = workbook.addWorksheet('Summary')
            summarySheet.addRow(['CA Report Summary'])
            summarySheet.addRow(['Total Revenue', reportData.summary.totalRevenue])
            summarySheet.addRow(['Total Expenses', reportData.summary.totalExpenses])
            summarySheet.addRow(['Net Profit', reportData.summary.netProfit])
            summarySheet.addRow(['Total GST', reportData.summary.totalGST])
            summarySheet.addRow(['Pending Payments', reportData.summary.pendingPayments])
            
            // P&L Sheet
            const plSheet = workbook.addWorksheet('Profit & Loss')
            plSheet.addRow(['Category', 'Amount'])
            reportData.profitLoss.forEach(item => {
                plSheet.addRow([item.category, item.amount])
            })
            
            // GST Sheet
            const gstSheet = workbook.addWorksheet('GST Data')
            gstSheet.addRow(['Month', 'CGST', 'SGST', 'IGST'])
            reportData.gstData.forEach(item => {
                gstSheet.addRow([item.month, item.cgst, item.sgst, item.igst])
            })
            
            // Invoices Sheet
            const invoiceSheet = workbook.addWorksheet('Invoices')
            invoiceSheet.addRow(['Invoice Number', 'Date', 'Customer', 'Amount', 'GST', 'Total', 'Status'])
            reportData.invoices.forEach(invoice => {
                invoiceSheet.addRow([
                    invoice.invoiceNumber,
                    invoice.date,
                    invoice.customerName,
                    invoice.subtotal,
                    (invoice.cgst + invoice.sgst + invoice.igst),
                    invoice.total,
                    invoice.status
                ])
            })
            
            const buffer = await workbook.xlsx.writeBuffer()
            
            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            res.setHeader('Content-Disposition', `attachment; filename="CA-Report-${new Date().toISOString().split('T')[0]}.xlsx"`)
            res.send(buffer)
            
        } else if (format === 'csv') {
            // Generate CSV
            let csvContent = 'CA Report Summary\n'
            csvContent += `Total Revenue,${reportData.summary.totalRevenue}\n`
            csvContent += `Total Expenses,${reportData.summary.totalExpenses}\n`
            csvContent += `Net Profit,${reportData.summary.netProfit}\n`
            csvContent += `Total GST,${reportData.summary.totalGST}\n`
            csvContent += `Pending Payments,${reportData.summary.pendingPayments}\n\n`
            
            csvContent += 'Invoice Details\n'
            csvContent += 'Invoice Number,Date,Customer,Amount,GST,Total,Status\n'
            reportData.invoices.forEach(invoice => {
                csvContent += `${invoice.invoiceNumber},${invoice.date},${invoice.customerName},${invoice.subtotal},${invoice.cgst + invoice.sgst + invoice.igst},${invoice.total},${invoice.status}\n`
            })
            
            res.setHeader('Content-Type', 'text/csv')
            res.setHeader('Content-Disposition', `attachment; filename="CA-Report-${new Date().toISOString().split('T')[0]}.csv"`)
            res.send(csvContent)
        } else {
            res.status(400).json({ success: false, message: 'Invalid format. Use pdf, xlsx, or csv' })
        }
        
    } catch (error) {
        console.error('Export CA Report Error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// Email CA Report
export const emailCAReport = async (req, res) => {
    try {
        const { email, dateFilter = 'month', startDate, endDate } = req.body
        
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email address is required' })
        }
        
        // Get CA report data
        const reportReq = { query: { dateFilter, startDate, endDate } }
        let reportData
        
        try {
            await new Promise((resolve, reject) => {
                const mockRes = {
                    status: (code) => ({
                        json: (data) => {
                            if (code === 200) {
                                reportData = data.data
                                resolve()
                            } else {
                                reject(new Error(data.message))
                            }
                        }
                    })
                }
                getCAReport(reportReq, mockRes)
            })
        } catch (error) {
            return res.status(500).json({ success: false, message: 'Failed to generate report data' })
        }
        
        // Generate PDF attachment
        const browser = await puppeteer.launch({ headless: true })
        const page = await browser.newPage()
        
        const htmlContent = generateCAReportHTML(reportData)
        await page.setContent(htmlContent)
        
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
        })
        
        await browser.close()
        
        // Setup email transporter
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER || 'your-email@gmail.com',
                pass: process.env.EMAIL_PASS || 'your-app-password'
            }
        })
        
        // Email content
        const mailOptions = {
            from: process.env.EMAIL_USER || 'your-email@gmail.com',
            to: email,
            subject: `CA Report - ${new Date().toLocaleDateString()}`,
            html: `
                <h2>CA Report</h2>
                <p>Please find attached the CA Report for the requested period.</p>
                
                <h3>Summary:</h3>
                <ul>
                    <li>Total Revenue: ₹${reportData.summary.totalRevenue.toLocaleString('en-IN')}</li>
                    <li>Total Expenses: ₹${reportData.summary.totalExpenses.toLocaleString('en-IN')}</li>
                    <li>Net Profit: ₹${reportData.summary.netProfit.toLocaleString('en-IN')}</li>
                    <li>Total GST: ₹${reportData.summary.totalGST.toLocaleString('en-IN')}</li>
                    <li>Pending Payments: ₹${reportData.summary.pendingPayments.toLocaleString('en-IN')}</li>
                </ul>
                
                <p>Best regards,<br>Solar Business Management System</p>
            `,
            attachments: [
                {
                    filename: `CA-Report-${new Date().toISOString().split('T')[0]}.pdf`,
                    content: pdfBuffer
                }
            ]
        }
        
        await transporter.sendMail(mailOptions)
        
        res.status(200).json({
            success: true,
            message: `CA Report sent successfully to ${email}`
        })
        
    } catch (error) {
        console.error('Email CA Report Error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// WhatsApp CA Report
export const whatsappCAReport = async (req, res) => {
    try {
        const { whatsapp, dateFilter = 'month', startDate, endDate } = req.body
        
        if (!whatsapp) {
            return res.status(400).json({ success: false, message: 'WhatsApp number is required' })
        }
        
        // Get CA report data
        const reportReq = { query: { dateFilter, startDate, endDate } }
        let reportData
        
        try {
            await new Promise((resolve, reject) => {
                const mockRes = {
                    status: (code) => ({
                        json: (data) => {
                            if (code === 200) {
                                reportData = data.data
                                resolve()
                            } else {
                                reject(new Error(data.message))
                            }
                        }
                    })
                }
                getCAReport(reportReq, mockRes)
            })
        } catch (error) {
            return res.status(500).json({ success: false, message: 'Failed to generate report data' })
        }
        
        // Format WhatsApp message
        const message = `
🏢 *CA Report Summary*
📅 Date: ${new Date().toLocaleDateString()}

💰 *Financial Overview:*
• Total Revenue: ₹${reportData.summary.totalRevenue.toLocaleString('en-IN')}
• Total Expenses: ₹${reportData.summary.totalExpenses.toLocaleString('en-IN')}
• Net Profit: ₹${reportData.summary.netProfit.toLocaleString('en-IN')}
• Total GST: ₹${reportData.summary.totalGST.toLocaleString('en-IN')}
• Pending Payments: ₹${reportData.summary.pendingPayments.toLocaleString('en-IN')}

📊 *Key Metrics:*
• Profit Margin: ${reportData.summary.totalRevenue > 0 ? ((reportData.summary.netProfit / reportData.summary.totalRevenue) * 100).toFixed(2) : 0}%
• Total Invoices: ${reportData.invoices.length}
• GST Collected: ₹${reportData.summary.totalGST.toLocaleString('en-IN')}

📈 This report was generated automatically by Solar Business Management System.
        `.trim()
        
        // Send WhatsApp message (using WhatsApp Business API or third-party service)
        // For now, we'll simulate the API call
        try {
            // Replace with actual WhatsApp API integration
            const whatsappResponse = await axios.post('http://localhost:5000/api/whatsapp/send', {
                to: whatsapp,
                message: message
            })
            
            res.status(200).json({
                success: true,
                message: `CA Report sent to WhatsApp ${whatsapp}`
            })
        } catch (whatsappError) {
            // If WhatsApp API fails, still return success but with a note
            console.log('WhatsApp API not configured, but message prepared:', message)
            res.status(200).json({
                success: true,
                message: `CA Report prepared for WhatsApp ${whatsapp} (WhatsApp API configuration needed)`
            })
        }
        
    } catch (error) {
        console.error('WhatsApp CA Report Error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// Helper function to generate HTML for PDF
function generateCAReportHTML(data) {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>CA Report</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-card h3 { margin: 0 0 10px 0; color: #666; font-size: 14px; }
            .summary-card .amount { font-size: 24px; font-weight: bold; margin: 0; }
            .revenue { color: #4caf50; }
            .expense { color: #f44336; }
            .profit { color: #2196f3; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
            th, td { padding: 10px; border: 1px solid #ddd; text-align: left; }
            th { background-color: #f5f5f5; }
            .section-title { font-size: 18px; font-weight: bold; margin: 30px 0 15px 0; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>CA Report</h1>
            <p>Generated on ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="summary-grid">
            <div class="summary-card">
                <h3>Total Revenue</h3>
                <p class="amount revenue">₹${data.summary.totalRevenue.toLocaleString('en-IN')}</p>
            </div>
            <div class="summary-card">
                <h3>Total Expenses</h3>
                <p class="amount expense">₹${data.summary.totalExpenses.toLocaleString('en-IN')}</p>
            </div>
            <div class="summary-card">
                <h3>Net Profit</h3>
                <p class="amount profit">₹${data.summary.netProfit.toLocaleString('en-IN')}</p>
            </div>
        </div>
        
        <div class="section-title">Profit & Loss Statement</div>
        <table>
            <thead>
                <tr><th>Category</th><th>Amount (₹)</th></tr>
            </thead>
            <tbody>
                ${data.profitLoss.map(item => `
                    <tr>
                        <td>${item.category}</td>
                        <td>${item.amount.toLocaleString('en-IN')}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        
        <div class="section-title">GST Summary</div>
        <table>
            <thead>
                <tr><th>Month</th><th>CGST (₹)</th><th>SGST (₹)</th><th>IGST (₹)</th></tr>
            </thead>
            <tbody>
                ${data.gstData.map(item => `
                    <tr>
                        <td>${item.month}</td>
                        <td>${item.cgst.toLocaleString('en-IN')}</td>
                        <td>${item.sgst.toLocaleString('en-IN')}</td>
                        <td>${item.igst.toLocaleString('en-IN')}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        
        <div class="section-title">Recent Invoices</div>
        <table>
            <thead>
                <tr><th>Invoice #</th><th>Customer</th><th>Amount (₹)</th><th>Status</th></tr>
            </thead>
            <tbody>
                ${data.invoices.slice(0, 10).map(invoice => `
                    <tr>
                        <td>${invoice.invoiceNumber}</td>
                        <td>${invoice.customerName}</td>
                        <td>${invoice.total.toLocaleString('en-IN')}</td>
                        <td>${invoice.status}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    </body>
    </html>
    `
}
