import ExpenseModel from '../models/ExpenseModel.js'
import OrderModel from '../models/OrderModel.js'
import InstallationModel from '../models/InstallationModel.js'

// Get all expenses
export const getExpenses = async (req, res) => {
    try {
        const { category, status, relatedTo, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (category) filter.category = category
        if (status) filter.status = status
        if (relatedTo) filter.relatedTo = relatedTo
        if (startDate && endDate) {
            filter.expenseDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const expenses = await ExpenseModel.find(filter)
            .populate('orderId', 'orderNumber customer.name')
            .populate('installationId', 'installationNumber customer.name')
            .sort({ expenseDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await ExpenseModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: expenses,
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

// Get expense by ID
export const getExpenseById = async (req, res) => {
    try {
        const expense = await ExpenseModel.findById(req.params.id)
            .populate('orderId')
            .populate('installationId')

        if (!expense) {
            return res.status(404).json({ success: false, message: 'Expense not found' })
        }
        res.status(200).json({ success: true, data: expense })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new expense
export const createExpense = async (req, res) => {
    try {
        const expenseData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const expense = new ExpenseModel(expenseData)
        await expense.save()
        
        res.status(201).json({
            success: true,
            message: 'Expense created successfully',
            data: expense
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update expense
export const updateExpense = async (req, res) => {
    try {
        const expense = await ExpenseModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!expense) {
            return res.status(404).json({ success: false, message: 'Expense not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Expense updated successfully',
            data: expense
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Approve expense
export const approveExpense = async (req, res) => {
    try {
        const expense = await ExpenseModel.findByIdAndUpdate(
            req.params.id,
            {
                status: 'Approved',
                approvedBy: req.user?.id || 'system',
                approvedAt: new Date(),
                updatedAt: new Date()
            },
            { new: true }
        )
        
        if (!expense) {
            return res.status(404).json({ success: false, message: 'Expense not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Expense approved successfully',
            data: expense
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get expense statistics
export const getExpenseStatistics = async (req, res) => {
    try {
        const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        const currentYear = new Date(new Date().getFullYear(), 0, 1)

        // Monthly expenses
        const monthlyExpenses = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: { $gte: currentMonth },
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: '$totalAmount' },
                    count: { $sum: 1 }
                }
            }
        ])

        // Yearly expenses
        const yearlyExpenses = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: { $gte: currentYear },
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: '$totalAmount' },
                    count: { $sum: 1 }
                }
            }
        ])

        // Category-wise expenses
        const categoryExpenses = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: { $gte: currentMonth },
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: '$category',
                    totalAmount: { $sum: '$totalAmount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { totalAmount: -1 } }
        ])

        // Monthly trend (last 6 months)
        const monthlyTrend = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: { 
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) 
                    },
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: '$expenseDate' },
                        month: { $month: '$expenseDate' }
                    },
                    totalAmount: { $sum: '$totalAmount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ])

        res.status(200).json({
            success: true,
            data: {
                monthly: monthlyExpenses[0] || { totalAmount: 0, count: 0 },
                yearly: yearlyExpenses[0] || { totalAmount: 0, count: 0 },
                categoryWise: categoryExpenses,
                monthlyTrend
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get profit calculation
export const getProfitCalculation = async (req, res) => {
    try {
        const { startDate, endDate } = req.query
        
        let dateFilter = {}
        if (startDate && endDate) {
            dateFilter = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        } else {
            // Default to current month
            const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
            dateFilter = { $gte: currentMonth }
        }

        // Get revenue from paid invoices
        const revenue = await OrderModel.aggregate([
            {
                $match: {
                    createdAt: dateFilter,
                    paymentStatus: 'Fully Paid'
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$pricing.grandTotal' },
                    orderCount: { $sum: 1 }
                }
            }
        ])

        // Get expenses
        const expenses = await ExpenseModel.aggregate([
            {
                $match: {
                    expenseDate: dateFilter,
                    status: 'Approved'
                }
            },
            {
                $group: {
                    _id: null,
                    totalExpenses: { $sum: '$totalAmount' },
                    expenseCount: { $sum: 1 }
                }
            }
        ])

        const totalRevenue = revenue[0]?.totalRevenue || 0
        const totalExpenses = expenses[0]?.totalExpenses || 0
        const profit = totalRevenue - totalExpenses
        const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0

        res.status(200).json({
            success: true,
            data: {
                revenue: {
                    total: totalRevenue,
                    orderCount: revenue[0]?.orderCount || 0
                },
                expenses: {
                    total: totalExpenses,
                    expenseCount: expenses[0]?.expenseCount || 0
                },
                profit: {
                    amount: profit,
                    margin: profitMargin.toFixed(2)
                }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
