import PaymentModel from '../models/PaymentModel.js'
import InvoiceModel from '../models/InvoiceModel.js'
import OrderModel from '../models/OrderModel.js'
import ClientModel from '../models/ClientModel.js'

// Get all payments
export const getPayments = async (req, res) => {
    try {
        const { status, customer, paymentMethod, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (status) filter.status = status
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (paymentMethod) filter.paymentMethod = paymentMethod
        if (startDate && endDate) {
            filter.paymentDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const payments = await PaymentModel.find(filter)
            .populate('invoiceId', 'invoiceNumber total status')
            .populate('orderId', 'orderNumber')
            .populate('customer.customerId', 'name email phone')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await PaymentModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: payments,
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

// Get payment by ID
export const getPaymentById = async (req, res) => {
    try {
        const payment = await PaymentModel.findById(req.params.id)
            .populate('invoiceId')
            .populate('orderId')
            .populate('customer.customerId')

        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment not found' })
        }
        res.status(200).json({ success: true, data: payment })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new payment
export const createPayment = async (req, res) => {
    try {
        const paymentData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const payment = new PaymentModel(paymentData)
        await payment.save()

        // Update invoice payment status if invoiceId is provided
        if (payment.invoiceId) {
            const invoice = await InvoiceModel.findById(payment.invoiceId)
            if (invoice) {
                const totalReceived = (invoice.totalAmountReceived || 0) + payment.amount
                
                let paymentStatus = 'pending'
                if (totalReceived >= invoice.total) {
                    paymentStatus = 'paid'
                } else if (totalReceived > 0) {
                    paymentStatus = 'partial'
                }

                await InvoiceModel.findByIdAndUpdate(payment.invoiceId, {
                    totalAmountReceived: totalReceived,
                    status: paymentStatus,
                    $push: {
                        paymentRecords: {
                            amountPaid: payment.amount,
                            datePaid: payment.paymentDate,
                            paymentMethod: payment.paymentMethod,
                            note: payment.notes,
                            paidBy: payment.customer.name
                        }
                    }
                })

                // Update order payment status if linked
                if (payment.orderId) {
                    let orderPaymentStatus = 'Pending'
                    if (totalReceived >= invoice.total) {
                        orderPaymentStatus = 'Fully Paid'
                    } else if (totalReceived > 0) {
                        orderPaymentStatus = 'Advance Paid'
                    }

                    await OrderModel.findByIdAndUpdate(payment.orderId, {
                        paymentStatus: orderPaymentStatus
                    })
                }
            }
        }
        
        res.status(201).json({
            success: true,
            message: 'Payment recorded successfully',
            data: payment
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update payment
export const updatePayment = async (req, res) => {
    try {
        const payment = await PaymentModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!payment) {
            return res.status(404).json({ success: false, message: 'Payment not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Payment updated successfully',
            data: payment
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get payment statistics
export const getPaymentStatistics = async (req, res) => {
    try {
        const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        
        // Total payments received this month
        const monthlyPayments = await PaymentModel.aggregate([
            {
                $match: {
                    paymentDate: { $gte: currentMonth },
                    status: 'Received'
                }
            },
            {
                $group: {
                    _id: null,
                    totalAmount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])

        // Payment method breakdown
        const paymentMethodStats = await PaymentModel.aggregate([
            {
                $match: {
                    paymentDate: { $gte: currentMonth },
                    status: 'Received'
                }
            },
            {
                $group: {
                    _id: '$paymentMethod',
                    totalAmount: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])

        // Pending payments
        const pendingPayments = await InvoiceModel.aggregate([
            {
                $match: {
                    status: { $in: ['pending', 'partial'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalPending: { $sum: { $subtract: ['$total', { $ifNull: ['$totalAmountReceived', 0] }] } },
                    count: { $sum: 1 }
                }
            }
        ])

        // Overdue payments (invoices past due date)
        const overduePayments = await InvoiceModel.aggregate([
            {
                $match: {
                    status: { $in: ['pending', 'partial'] },
                    dueDate: { $lt: new Date() }
                }
            },
            {
                $group: {
                    _id: null,
                    totalOverdue: { $sum: { $subtract: ['$total', { $ifNull: ['$totalAmountReceived', 0] }] } },
                    count: { $sum: 1 }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                monthly: monthlyPayments[0] || { totalAmount: 0, count: 0 },
                paymentMethods: paymentMethodStats,
                pending: pendingPayments[0] || { totalPending: 0, count: 0 },
                overdue: overduePayments[0] || { totalOverdue: 0, count: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get pending payments for reminders
export const getPendingPayments = async (req, res) => {
    try {
        const { reminderDays = 7 } = req.query
        const reminderDate = new Date()
        reminderDate.setDate(reminderDate.getDate() + parseInt(reminderDays))

        const pendingInvoices = await InvoiceModel.find({
            status: { $in: ['pending', 'partial'] },
            dueDate: { $lte: reminderDate }
        })
        .populate('client')
        .select('invoiceNumber client total totalAmountReceived dueDate status')
        .sort({ dueDate: 1 })

        const pendingPayments = pendingInvoices.map(invoice => ({
            invoiceId: invoice._id,
            invoiceNumber: invoice.invoiceNumber,
            customer: invoice.client,
            totalAmount: invoice.total,
            paidAmount: invoice.totalAmountReceived || 0,
            pendingAmount: invoice.total - (invoice.totalAmountReceived || 0),
            dueDate: invoice.dueDate,
            daysOverdue: Math.ceil((new Date() - new Date(invoice.dueDate)) / (1000 * 60 * 60 * 24)),
            status: invoice.status
        }))

        res.status(200).json({
            success: true,
            data: pendingPayments
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
