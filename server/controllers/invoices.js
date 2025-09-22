
import express from 'express'
import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import puppeteer from 'puppeteer'
import PDFDocument from 'pdfkit'
import moment from 'moment'

import InvoiceModel from '../models/InvoiceModel.js'
import ClientModel from '../models/ClientModel.js'
import OrderModel from '../models/OrderModel.js'
import PaymentModel from '../models/PaymentModel.js'
import SettingsModel from '../models/SettingsModel.js'
import invoiceTemplate from '../documents/invoice.js'

// Get all invoices with enhanced filtering and pagination
export const getInvoices = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 10, 
            status, 
            customer, 
            dateFrom, 
            dateTo,
            invoiceType,
            search 
        } = req.query

        let filter = {}
        
        if (status) filter.status = status
        if (customer) filter.client = customer
        if (invoiceType) filter.invoiceType = invoiceType
        
        if (dateFrom || dateTo) {
            filter.createdAt = {}
            if (dateFrom) filter.createdAt.$gte = new Date(dateFrom)
            if (dateTo) filter.createdAt.$lte = new Date(dateTo)
        }

        if (search) {
            filter.$or = [
                { invoiceNumber: { $regex: search, $options: 'i' } },
                { 'client.name': { $regex: search, $options: 'i' } },
                { 'client.email': { $regex: search, $options: 'i' } }
            ]
        }

        const invoices = await InvoiceModel.find(filter)
            .populate('client', 'name email phone address')
            .populate('order', 'orderNumber items')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await InvoiceModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: invoices,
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

// Get invoice by ID with related data
export const getInvoice = async (req, res) => {
    try {
        const invoice = await InvoiceModel.findById(req.params.id)
            .populate('client', 'name email phone address')
            .populate('order', 'orderNumber items dealer')

        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }

        // Get payment history for this invoice
        const payments = await PaymentModel.find({ invoice: invoice._id })
            .sort({ createdAt: -1 })

        res.status(200).json({
            success: true,
            data: invoice,
            payments
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new GST-compliant invoice
export const createInvoice = async (req, res) => {
    try {
        console.log('Creating invoice with data:', JSON.stringify(req.body, null, 2))
        
        const {
            client,
            order,
            items = [],
            invoiceType = 'final',
            advanceAmount = 0,
            notes = '',
            dueDate,
            // Legacy fields for backward compatibility
            name,
            email,
            phone,
            address,
            subTotal,
            total,
            taxRate,
            currency = 'INR'
        } = req.body

        // Normalize client: if frontend sends an object instead of ObjectId, treat it as legacy simple customer
        let normalizedClient = client
        let nameFromClient, emailFromClient, phoneFromClient, addressFromClient
        if (client && typeof client === 'object' && !mongoose.Types.ObjectId.isValid(client)) {
            nameFromClient = client.name
            emailFromClient = client.email
            phoneFromClient = client.phone
            addressFromClient = client.address
            normalizedClient = undefined
        }

        // Helper function to safely parse numbers
        const safeParseFloat = (value, defaultValue = 0) => {
            if (value === null || value === undefined || value === '') return defaultValue
            const parsed = parseFloat(value)
            return isNaN(parsed) ? defaultValue : parsed
        }

        // Handle legacy invoice format
        let invoiceData
        if ((name || nameFromClient) && !normalizedClient) {
            // Legacy format - create simple invoice
            const lastInvoice = await InvoiceModel.findOne().sort({ createdAt: -1 })
            const invoiceNumber = generateInvoiceNumber(lastInvoice?.invoiceNumber, 'INV')
            // If we got flat customer fields, upsert a Client and link it
            let createdClientId
            try {
                createdClientId = await upsertClientFromFields({
                    name: name || nameFromClient,
                    email: email || emailFromClient,
                    phone: phone || phoneFromClient,
                    address: address || addressFromClient,
                    userId: req.user?.id
                })
            } catch (_) {}
            
            const parsedSubTotal = safeParseFloat(subTotal, 0)
            const parsedTotal = safeParseFloat(total, parsedSubTotal)
            const parsedTaxRate = safeParseFloat(taxRate, 0)
            
            invoiceData = {
                invoiceNumber,
                items: items.length > 0 ? items : [{
                    description: 'Service',
                    quantity: 1,
                    rate: parsedSubTotal,
                    amount: parsedSubTotal
                }],
                subtotal: parsedSubTotal,
                total: parsedTotal,
                taxRate: parsedTaxRate,
                cgst: 0,
                sgst: 0,
                igst: 0,
                totalTax: 0,
                currency,
                notes,
                dueDate: dueDate ? new Date(dueDate) : moment().add(30, 'days').toDate(),
                status: 'draft',
                createdBy: req.user?.id || 'system',
                // store simple client info as flat fields for legacy compatibility
                clientName: (name || nameFromClient) || 'Unknown Client',
                clientEmail: (email || emailFromClient) || '',
                clientPhone: (phone || phoneFromClient) || '',
                clientAddress: (address || addressFromClient) || '',
                // Also link to created/updated client if available
                client: createdClientId
            }
        } else {
            // New format with full GST compliance
            const settings = await SettingsModel.findOne() || {}
            const lastInvoice = await InvoiceModel.findOne().sort({ createdAt: -1 })
            const invoiceNumber = generateInvoiceNumber(lastInvoice?.invoiceNumber, settings.invoice?.prefix)

            // Validate required fields
            if (!items || items.length === 0) {
                return res.status(400).json({ 
                    success: false, 
                    message: 'At least one item is required' 
                })
            }

            // Validate and sanitize items
            const validItems = items.map(item => ({
                ...item,
                quantity: safeParseFloat(item.quantity, 1),
                rate: safeParseFloat(item.rate, 0),
                amount: safeParseFloat(item.amount, safeParseFloat(item.quantity, 1) * safeParseFloat(item.rate, 0))
            }))

            // Calculate totals with GST
            const calculations = calculateInvoiceTotals(validItems, settings.tax?.gstRate || 18)

            invoiceData = {
                invoiceNumber,
                client: normalizedClient,
                order,
                items: validItems,
                invoiceType,
                advanceAmount: safeParseFloat(advanceAmount, 0),
                notes,
                dueDate: dueDate ? new Date(dueDate) : moment().add(30, 'days').toDate(),
                
                // Tax calculations - ensure all are valid numbers
                subtotal: safeParseFloat(calculations.subtotal, 0),
                cgst: safeParseFloat(calculations.cgst, 0),
                sgst: safeParseFloat(calculations.sgst, 0),
                igst: safeParseFloat(calculations.igst, 0),
                totalTax: safeParseFloat(calculations.totalTax, 0),
                total: safeParseFloat(calculations.total, 0),
                
                // GST details from settings
                gstNumber: settings.tax?.gstNumber || '',
                panNumber: settings.tax?.panNumber || '',
                
                // Company details
                companyDetails: settings.company || {},
                
                status: 'draft',
                createdBy: req.user?.id || 'system'
            }
        }

        // Final validation before saving - ensure no NaN values
        const validateData = (obj) => {
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'number' && isNaN(value)) {
                    console.error(`NaN detected in field: ${key}`)
                    obj[key] = 0
                }
            }
            return obj
        }

        const validatedData = validateData(invoiceData)
        console.log('Final invoice data before save:', JSON.stringify(validatedData, null, 2))

        const invoice = new InvoiceModel(validatedData)
        await invoice.save()

        // Update order with invoice reference if order exists
        if (order && mongoose.Types.ObjectId.isValid(order)) {
            try {
                await OrderModel.findByIdAndUpdate(order, {
                    $push: { invoices: invoice._id },
                    invoiceStatus: invoiceType === 'advance' ? 'advance_invoiced' : 'fully_invoiced'
                })
            } catch (orderError) {
                console.log('Order update error:', orderError.message)
            }
        }

        // Try to populate, but don't fail if references don't exist
        let populatedInvoice
        try {
            populatedInvoice = await InvoiceModel.findById(invoice._id)
                .populate('client', 'name email phone address')
                .populate('order', 'orderNumber')
        } catch (populateError) {
            populatedInvoice = invoice
        }

        res.status(201).json({
            success: true,
            message: 'Invoice created successfully',
            data: populatedInvoice
        })
    } catch (error) {
        console.error('Invoice creation error:', error)
        res.status(400).json({ 
            success: false, 
            message: error.message || 'Failed to create invoice',
            error: error.toString()
        })
    }
}

// Update invoice
export const updateInvoice = async (req, res) => {
    try {
        const { items, clientName, clientEmail, clientPhone, clientAddress, ...updateData } = req.body

        // Recalculate totals if items are updated
        if (items) {
            const settings = await SettingsModel.findOne() || {}
            const calculations = calculateInvoiceTotals(items, settings.tax?.gstRate || 18)
            
            updateData.items = items
            updateData.subtotal = calculations.subtotal
            updateData.cgst = calculations.cgst
            updateData.sgst = calculations.sgst
            updateData.igst = calculations.igst
            updateData.totalTax = calculations.totalTax
            updateData.total = calculations.total
        }

        updateData.updatedAt = new Date()

        const invoice = await InvoiceModel.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).populate('client', 'name email phone address')

        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }

        res.status(200).json({
            success: true,
            message: 'Invoice updated successfully',
            data: invoice
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Delete invoice
export const deleteInvoice = async (req, res) => {
    try {
        const invoice = await InvoiceModel.findByIdAndDelete(req.params.id)
        
        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }

        // Remove invoice reference from order
        if (invoice.order) {
            await OrderModel.findByIdAndUpdate(invoice.order, {
                $pull: { invoices: invoice._id }
            })
        }

        res.status(200).json({
            success: true,
            message: 'Invoice deleted successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Send invoice via email with PDF attachment
export const sendInvoice = async (req, res) => {
    try {
        const { emailTo, subject, message } = req.body
        
        const invoice = await InvoiceModel.findById(req.params.id)
            .populate('client', 'name email phone address')
            .populate('order', 'orderNumber items')

        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }

        // Get settings for email configuration
        const settings = await SettingsModel.findOne() || {}

        // Generate PDF
        const pdfBuffer = await generateInvoicePDF(invoice, settings)

        // Configure email transporter
        const transporter = nodemailer.createTransporter({
            host: settings.email?.smtpHost || 'smtp.gmail.com',
            port: settings.email?.smtpPort || 587,
            secure: false,
            auth: {
                user: settings.email?.username || process.env.EMAIL_USER,
                pass: settings.email?.password || process.env.EMAIL_PASS
            }
        })

        const mailOptions = {
            from: settings.email?.fromEmail || settings.company?.email,
            to: emailTo || invoice.client.email,
            subject: subject || `Invoice ${invoice.invoiceNumber} from ${settings.company?.name}`,
            html: message || `
                <p>Dear ${invoice.client.name},</p>
                <p>Please find attached invoice ${invoice.invoiceNumber} for your recent order.</p>
                <p>Invoice Details:</p>
                <ul>
                    <li>Invoice Number: ${invoice.invoiceNumber}</li>
                    <li>Amount: ₹${invoice.total}</li>
                    <li>Due Date: ${moment(invoice.dueDate).format('DD/MM/YYYY')}</li>
                </ul>
                <p>Thank you for your business!</p>
                <p>Best regards,<br>${settings.company?.name}</p>
            `,
            attachments: [{
                filename: `Invoice-${invoice.invoiceNumber}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }]
        }

        await transporter.sendMail(mailOptions)

        // Update invoice status and sent history
        invoice.status = 'sent'
        invoice.sentHistory.push({
            sentTo: emailTo || invoice.client.email,
            sentAt: new Date(),
            sentBy: req.user?.id || 'system'
        })
        await invoice.save()

        res.status(200).json({
            success: true,
            message: 'Invoice sent successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Generate and download invoice PDF
export const downloadInvoicePDF = async (req, res) => {
    try {
        const invoice = await InvoiceModel.findById(req.params.id)
            .populate('client', 'name email phone address')
            .populate('order', 'orderNumber items')

        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }

        const settings = await SettingsModel.findOne() || {}
        const pdfBuffer = await generateInvoicePDF(invoice, settings)

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename=Invoice-${invoice.invoiceNumber}.pdf`,
            'Content-Length': pdfBuffer.length
        })

        res.send(pdfBuffer)
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Generate simple PDF using PDFKit
export const downloadSimplePDF = async (req, res) => {
    try {
        const id = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        
        const inv = await InvoiceModel.findById(id).populate('buyer consignee');
        if (!inv) return res.status(404).json({ error: 'Invoice not found' });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=invoice-${inv.invoiceNumber}.pdf`);

        const doc = new PDFDocument();
        doc.pipe(res);

        doc.fontSize(18).text(`Invoice: ${inv.invoiceNumber}`, { underline: true });
        doc.text(`Date: ${inv.date}`);
        doc.text(`Customer: ${inv?.buyer?.name || 'N/A'}`);
        doc.text(`Consignee: ${inv?.consignee?.name || 'N/A'}`);
        doc.text(`Subtotal: ${inv.subtotal}`);
        doc.text(`Total: ${inv.total}`);

        inv.items.forEach((it, idx) => {
            doc.text(`${idx + 1}. ${it.description} | Qty: ${it.quantity} | Rate: ${it.rate} | Amount: ${it.amount}`);
        });

        doc.end();
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

// Update invoice status
export const updateInvoiceStatus = async (req, res) => {
    try {
        const { status } = req.body
        
        const invoice = await InvoiceModel.findByIdAndUpdate(
            req.params.id,
            { status, updatedAt: new Date() },
            { new: true }
        ).populate('client', 'name email phone address')
        
        if (!invoice) {
            return res.status(404).json({ success: false, message: 'Invoice not found' })
        }
        
        res.status(200).json({
            success: true,
            message: `Invoice status updated to ${status}`,
            data: invoice
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get invoice statistics
export const getInvoiceStats = async (req, res) => {
    try {
        const stats = await InvoiceModel.aggregate([
            {
                $group: {
                    _id: null,
                    totalInvoices: { $sum: 1 },
                    totalAmount: { $sum: '$total' },
                    paidAmount: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'paid'] }, '$total', 0]
                        }
                    },
                    pendingAmount: {
                        $sum: {
                            $cond: [{ $ne: ['$status', 'paid'] }, '$total', 0]
                        }
                    },
                    overdueCount: {
                        $sum: {
                            $cond: [
                                { 
                                    $and: [
                                        { $lt: ['$dueDate', new Date()] },
                                        { $ne: ['$status', 'paid'] }
                                    ]
                                }, 
                                1, 
                                0
                            ]
                        }
                    }
                }
            }
        ])

        // Get monthly invoice trends
        const monthlyTrends = await InvoiceModel.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 },
                    amount: { $sum: '$total' }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 }
        ])

        res.status(200).json({
            success: true,
            data: {
                overview: stats[0] || {
                    totalInvoices: 0,
                    totalAmount: 0,
                    paidAmount: 0,
                    pendingAmount: 0,
                    overdueCount: 0
                },
                monthlyTrends
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Helper functions
const generateInvoiceNumber = (lastInvoiceNumber, prefix = 'INV') => {
    const currentYear = new Date().getFullYear()
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0')
    
    if (!lastInvoiceNumber) {
        return `${prefix}${currentYear}${currentMonth}001`
    }
    
    const lastNumber = parseInt(lastInvoiceNumber.slice(-3))
    const newNumber = String(lastNumber + 1).padStart(3, '0')
    
    return `${prefix}${currentYear}${currentMonth}${newNumber}`
}

const calculateInvoiceTotals = (items, gstRate = 18) => {
    // Helper function to safely parse numbers
    const safeNum = (value, defaultValue = 0) => {
        if (value === null || value === undefined || value === '') return defaultValue
        const parsed = parseFloat(value)
        return isNaN(parsed) ? defaultValue : parsed
    }
    
    // Calculate subtotal with safe number parsing
    const subtotal = items.reduce((sum, item) => {
        const quantity = safeNum(item.quantity, 1)
        const rate = safeNum(item.rate, 0)
        return sum + (quantity * rate)
    }, 0)
    
    // Ensure GST rate is valid
    const validGstRate = safeNum(gstRate, 18)
    
    // For intra-state: CGST + SGST, for inter-state: IGST
    const isInterState = false // This should be determined based on customer state vs company state
    
    let cgst = 0, sgst = 0, igst = 0
    
    if (isInterState) {
        igst = (subtotal * validGstRate) / 100
    } else {
        cgst = (subtotal * (validGstRate / 2)) / 100
        sgst = (subtotal * (validGstRate / 2)) / 100
    }
    
    const totalTax = cgst + sgst + igst
    const total = subtotal + totalTax
    
    // Ensure all returned values are valid numbers
    return {
        subtotal: safeNum(Math.round(subtotal * 100) / 100),
        cgst: safeNum(Math.round(cgst * 100) / 100),
        sgst: safeNum(Math.round(sgst * 100) / 100),
        igst: safeNum(Math.round(igst * 100) / 100),
        totalTax: safeNum(Math.round(totalTax * 100) / 100),
        total: safeNum(Math.round(total * 100) / 100)
    }
}

const generateInvoicePDF = async (invoice, settings) => {
    const browser = await puppeteer.launch({ headless: true })
    const page = await browser.newPage()
    
    const html = invoiceTemplate(invoice, settings)
    
    await page.setContent(html, { waitUntil: 'networkidle0' })
    
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
            top: '0mm',
            right: '0mm',
            bottom: '0mm',
            left: '0mm'
        }
    })
    
    await browser.close()
    return pdfBuffer
}

// Legacy functions for backward compatibility
export const getInvoicesByUser = async (req, res) => {
    const { searchQuery } = req.query
    try {
        const invoices = await InvoiceModel.find({ creator: searchQuery })
        res.status(200).json({ data: invoices })
    } catch (error) {
        res.status(404).json({ message: error.message })
    }
}

export const getTotalCount = async (req, res) => {
    const { searchQuery } = req.query
    try {
        const totalCount = await InvoiceModel.countDocuments({ creator: searchQuery })
        res.status(200).json(totalCount)
    } catch (error) {
        res.status(404).json({ message: error.message })
    }
}