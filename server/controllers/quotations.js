import QuotationModel from '../models/QuotationModel.js'
import ClientModel from '../models/ClientModel.js'
import ProductModel from '../models/ProductModel.js'
import SettingsModel from '../models/SettingsModel.js'
import whatsappService from '../services/whatsappService.js'
import nodemailer from 'nodemailer'
import puppeteer from 'puppeteer'
import moment from 'moment'

// Get all quotations
export const getQuotations = async (req, res) => {
    try {
        const { status, customer, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (status) filter.status = status
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (startDate && endDate) {
            filter.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

// Upsert a client using flat fields and return the _id (shared logic with invoices controller)
const upsertClientFromFields = async ({ name, email, phone, address, userId }) => {
    if (!name && !email && !phone) return null
    const query = {}
    if (email) query.email = email
    else if (phone) query.phone = phone
    else query.name = name
    let existing = await ClientModel.findOne(query)
    if (!existing) {
        const created = await ClientModel.create({
            name: name || 'Customer',
            email: email || '',
            phone: phone || '',
            address: address || '',
            userId: userId ? [String(userId)] : []
        })
        return created?._id
    } else {
        existing.name = name || existing.name
        existing.email = email || existing.email
        existing.phone = phone || existing.phone
        existing.address = address || existing.address
        if (userId) {
            const uid = String(userId)
            if (!existing.userId?.includes(uid)) existing.userId = [...(existing.userId||[]), uid]
        }
        await existing.save()
        return existing._id
    }
}

        const quotations = await QuotationModel.find(filter)
            .populate('customer.customerId', 'name email phone')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await QuotationModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: quotations,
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

// Get quotation by ID
export const getQuotationById = async (req, res) => {
    try {
        const quotation = await QuotationModel.findById(req.params.id)
            .populate('customer.customerId')
            .populate('items.productId')

        if (!quotation) {
            return res.status(404).json({ success: false, message: 'Quotation not found' })
        }

        // Update viewed status if not already viewed
        if (quotation.status === 'Sent' && !quotation.viewedAt) {
            quotation.status = 'Viewed'
            quotation.viewedAt = new Date()
            await quotation.save()
        }

        res.status(200).json({ success: true, data: quotation })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new quotation
export const createQuotation = async (req, res) => {
    try {
        const quotationData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        // Upsert client from provided customer fields and link
        try {
            const cust = quotationData.customer || {}
            const clientId = await upsertClientFromFields({
                name: cust.name,
                email: cust.email,
                phone: cust.phone,
                address: cust.address,
                userId: req.user?.id
            })
            quotationData.customer = {
                ...cust,
                customerId: clientId
            }
        } catch (_) {}

        // Calculate pricing
        let subTotal = 0
        let totalDiscount = 0
        let totalCGST = 0
        let totalSGST = 0
        let totalIGST = 0

        for (let item of quotationData.items) {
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

        quotationData.pricing = {
            subTotal,
            totalDiscount,
            totalCGST,
            totalSGST,
            totalIGST,
            totalGST: totalCGST + totalSGST + totalIGST,
            grandTotal: subTotal - totalDiscount + totalCGST + totalSGST + totalIGST
        }

        // Set valid until date (default 30 days)
        if (!quotationData.validUntil) {
            quotationData.validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }

        const quotation = new QuotationModel(quotationData)
        await quotation.save()
        
        res.status(201).json({
            success: true,
            message: 'Quotation created successfully',
            data: quotation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update quotation
export const updateQuotation = async (req, res) => {
    try {
        const quotation = await QuotationModel.findById(req.params.id)
        
        if (!quotation) {
            return res.status(404).json({ success: false, message: 'Quotation not found' })
        }

        // Don't allow updates if quotation is accepted or expired
        if (['Accepted', 'Expired'].includes(quotation.status)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Cannot update accepted or expired quotation' 
            })
        }

        // If customer fields provided, upsert and attach id
        if (req.body?.customer) {
            try {
                const cust = req.body.customer
                const clientId = await upsertClientFromFields({
                    name: cust.name,
                    email: cust.email,
                    phone: cust.phone,
                    address: cust.address,
                    userId: req.user?.id
                })
                req.body.customer = { ...cust, customerId: clientId }
            } catch (_) {}
        }

        const updatedQuotation = await QuotationModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        res.status(200).json({
            success: true,
            message: 'Quotation updated successfully',
            data: updatedQuotation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Send quotation via email
export const sendQuotationEmail = async (req, res) => {
    try {
        const quotation = await QuotationModel.findById(req.params.id)
            .populate('customer.customerId')
            .populate('items.productId')

        if (!quotation) {
            return res.status(404).json({ success: false, message: 'Quotation not found' })
        }

        // Generate PDF
        const pdfBuffer = await generateQuotationPDF(quotation)

        // Send email
        const transporter = nodemailer.createTransporter({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER || 'shradha22899@gmail.com',
                pass: process.env.EMAIL_PASS || 'fuzd suym lzcg qrdl'
            }
        })

        const mailOptions = {
            from: `"Solar Installation System" <${process.env.EMAIL_USER || 'shradha22899@gmail.com'}>`,
            to: quotation.customer.email,
            subject: `Quotation #${quotation.quotationNumber} - Solar Installation System`,
            html: generateQuotationEmailHTML(quotation),
            attachments: [{
                filename: `Quotation_${quotation.quotationNumber}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }]
        }

        await transporter.sendMail(mailOptions)

        // Update quotation status and sent via
        quotation.status = 'Sent'
        quotation.sentVia.push({
            method: 'Email',
            sentAt: new Date(),
            recipient: quotation.customer.email
        })
        await quotation.save()

        res.status(200).json({
            success: true,
            message: 'Quotation sent successfully via email'
        })

    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Accept quotation
export const acceptQuotation = async (req, res) => {
    try {
        const quotation = await QuotationModel.findById(req.params.id)
        
        if (!quotation) {
            return res.status(404).json({ success: false, message: 'Quotation not found' })
        }

        if (quotation.status !== 'Viewed' && quotation.status !== 'Sent') {
            return res.status(400).json({ 
                success: false, 
                message: 'Quotation cannot be accepted in current status' 
            })
        }

        quotation.status = 'Accepted'
        quotation.acceptedAt = new Date()
        await quotation.save()

        // Create order from quotation
        const orderData = {
            customer: quotation.customer,
            items: quotation.items,
            pricing: quotation.pricing,
            quotationId: quotation._id,
            status: 'New',
            notes: `Created from quotation ${quotation.quotationNumber}`
        }

        const order = new OrderModel(orderData)
        await order.save()

        res.status(200).json({
            success: true,
            message: 'Quotation accepted and order created',
            data: { quotation, order }
        })

    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Reject quotation
export const rejectQuotation = async (req, res) => {
    try {
        const { rejectionReason } = req.body
        
        const quotation = await QuotationModel.findByIdAndUpdate(
            req.params.id,
            {
                status: 'Rejected',
                rejectedAt: new Date(),
                rejectionReason,
                updatedAt: new Date()
            },
            { new: true }
        )
        
        if (!quotation) {
            return res.status(404).json({ success: false, message: 'Quotation not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Quotation rejected',
            data: quotation
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Generate quotation PDF for housing format
export const generateHousingQuotationPDF = async (req, res) => {
    try {
        const quotationData = req.body
        const htmlContent = generateHousingQuotationHTML(quotationData)
        
        const browser = await puppeteer.launch({ 
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        })
        const page = await browser.newPage()
        
        await page.setContent(htmlContent, { 
            waitUntil: ['networkidle0', 'domcontentloaded'],
            timeout: 30000
        })
        // Ensure print CSS (page breaks) are applied
        try { await page.emulateMediaType('print') } catch(_) {}
        
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: '8mm', right: '8mm', bottom: '8mm', left: '8mm' }
        })
        
        await browser.close()
        
        res.setHeader('Content-Type', 'application/pdf')
        res.setHeader('Content-Disposition', `attachment; filename=Solar_Quotation_${quotationData.quotationNo}.pdf`)
        res.send(pdfBuffer)
        
    } catch (error) {
        console.error('PDF generation error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// Generate quotation PDF
const generateQuotationPDF = async (quotation) => {
    const htmlContent = generateQuotationHTML(quotation)
    
    const browser = await puppeteer.launch({ 
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    })
    const page = await browser.newPage()
    
    await page.setContent(htmlContent, { 
        waitUntil: ['networkidle0', 'domcontentloaded'],
        timeout: 30000
    })
    
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' }
    })
    
    await browser.close()
    return pdfBuffer
}

// Generate quotation HTML template
const generateQuotationHTML = (quotation) => {
    const itemsHtml = quotation.items.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${item.name}</td>
            <td>${item.hsn || ''}</td>
            <td>${item.quantity}</td>
            <td>₹${item.unitPrice}</td>
            <td>₹${item.amount}</td>
            <td>${item.cgst || 9}%</td>
            <td>${item.sgst || 9}%</td>
            <td>₹${item.total}</td>
        </tr>
    `).join('')

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
            .quotation-container { max-width: 800px; margin: 0 auto; border: 2px solid #000; }
            .header { display: flex; justify-content: space-between; padding: 20px; border-bottom: 1px solid #000; }
            .company-info h1 { margin: 0; font-size: 24px; }
            .quotation-title h2 { margin: 0; font-size: 28px; background: #f0f0f0; padding: 10px 20px; border: 2px solid #000; }
            .details-section { display: flex; padding: 20px; }
            .customer-details { flex: 1; }
            .quotation-info { flex: 1; border-left: 1px solid #000; padding-left: 20px; }
            .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .items-table th, .items-table td { border: 1px solid #000; padding: 8px; text-align: center; }
            .items-table th { background: #f0f0f0; }
            .totals { text-align: right; padding: 20px; }
            .total-row { font-weight: bold; font-size: 18px; }
        </style>
    </head>
    <body>
        <div class="quotation-container">
            <div class="header">
                <div class="company-info">
                    <h1>MxPower Solar Pvt. Ltd.</h1>
                    <p>Powered by Renewable Energy</p>
                    <p>www.mxpowersolar.in</p>
                </div>
                <div class="quotation-title">
                    <h2>QUOTATION</h2>
                </div>
            </div>
            
            <div class="details-section">
                <div class="customer-details">
                    <h3>Customer Details:</h3>
                    <p><strong>Name:</strong> ${quotation.customer.name}</p>
                    <p><strong>Address:</strong> ${quotation.customer.address}</p>
                    <p><strong>Phone:</strong> ${quotation.customer.phone}</p>
                    <p><strong>Email:</strong> ${quotation.customer.email}</p>
                </div>
                <div class="quotation-info">
                    <p><strong>Quotation No:</strong> ${quotation.quotationNumber}</p>
                    <p><strong>Date:</strong> ${new Date(quotation.createdAt).toLocaleDateString()}</p>
                    <p><strong>Valid Until:</strong> ${new Date(quotation.validUntil).toLocaleDateString()}</p>
                </div>
            </div>

            <table class="items-table">
                <thead>
                    <tr>
                        <th>Sr.</th>
                        <th>Description</th>
                        <th>HSN</th>
                        <th>Qty</th>
                        <th>Rate</th>
                        <th>Amount</th>
                        <th>CGST</th>
                        <th>SGST</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>

            <div class="totals">
                <p>Subtotal: ₹${quotation.pricing.subTotal}</p>
                <p>CGST: ₹${quotation.pricing.totalCGST}</p>
                <p>SGST: ₹${quotation.pricing.totalSGST}</p>
                <p class="total-row">Grand Total: ₹${quotation.pricing.grandTotal}</p>
            </div>

            <div style="padding: 20px;">
                <h3>Terms & Conditions:</h3>
                <p>${quotation.termsAndConditions || 'Standard terms and conditions apply.'}</p>
                ${quotation.notes ? `<p><strong>Notes:</strong> ${quotation.notes}</p>` : ''}
            </div>
        </div>
    </body>
    </html>
    `
}

// Generate housing quotation HTML template
const generateHousingQuotationHTML = (quotationData) => {
    const equipmentRows = quotationData.equipment.map((item, index) => {
        const gstAmount = (item.amount * (item.gst?.rate || 0)) / 100
        const totalWithGst = item.amount + gstAmount
        return `
            <tr>
                <td>${index + 1}</td>
                <td>${item.item}</td>
                <td>${item.brand}</td>
                <td style="text-align: center;">${item.quantity}</td>
                <td style="text-align: right;">₹${item.rate.toLocaleString()}</td>
                <td style="text-align: right;">₹${item.amount.toLocaleString()}</td>
                <td style="text-align: center;">${item.gst?.rate || 0}%</td>
                <td style="text-align: right;">₹${totalWithGst.toLocaleString()}</td>
            </tr>
        `
    }).join('')

    // Services rows intentionally removed
    const servicesRows = ''

    const equipmentTotal = quotationData.equipment.reduce((sum, item) => sum + item.amount, 0)
    const servicesTotal = 0 // excluded
    const subtotal = equipmentTotal // exclude services
    const cgst = (subtotal * (quotationData.cgstRate || 0)) / 100
    const sgst = (subtotal * (quotationData.sgstRate || 0)) / 100
    const grandTotal = subtotal + cgst + sgst

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 8px 10px; color: #333; }
            .quotation-container { width: 100%; max-width: none; margin: 0 auto; }
            /* Top banner like screenshot: left/right blocks */
            .header { display: flex; justify-content: space-between; align-items: center; background: #1e62d0; color: white; padding: 22px 24px; border-radius: 10px; margin-bottom: 24px; page-break-inside: avoid; }
            .header-left { display: flex; flex-direction: column; }
            .capacity { font-size: 32px; font-weight: 700; letter-spacing: 0.5px; }
            .divider { width: 80px; height: 3px; background: rgba(255,255,255,0.9); margin: 8px 0 10px; border-radius: 2px; }
            .proposal-title { font-size: 18px; font-weight: 600; margin: 0; }
            .proposal-sub { font-size: 12px; opacity: 0.9; margin-top: 2px; }
            .header-right { text-align: right; }
            .for-label { font-size: 12px; opacity: 0.85; margin-bottom: 4px; }
            .customer-name { font-size: 18px; font-weight: 700; }
            .customer-loc { font-size: 12px; opacity: 0.9; margin-top: 2px; }
            .valid-till { font-size: 12px; margin-top: 8px; opacity: 0.95; }
            .info-section { display: flex; justify-content: space-between; margin-bottom: 30px; }
            .company-info, .customer-info { flex: 1; padding: 20px; background: #f8f9fa; border-radius: 8px; }
            .customer-info { margin-left: 20px; }
            .info-title { font-weight: bold; font-size: 18px; margin-bottom: 15px; color: #667eea; }
            .quotation-details { display: flex; justify-content: space-between; margin: 30px 0; padding: 20px; background: #e3f2fd; border-radius: 8px; }
            .system-specs { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 30px 0; }
            .system-specs h3 { color: #667eea; margin-bottom: 20px; }
            .specs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
            .spec-item { padding: 10px; background: white; border-radius: 5px; }
            .spec-label { font-size: 12px; color: #666; margin-bottom: 5px; }
            .spec-value { font-weight: bold; color: #333; }
            .items-table { width: 100%; border-collapse: collapse; margin: 30px 0; }
            .items-table th { background: #667eea; color: white; padding: 12px; text-align: left; }
            .items-table td { padding: 10px; border-bottom: 1px solid #ddd; }
            .items-table tr:nth-child(even) { background: #f8f9fa; }
            .totals-section { background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 30px 0; }
            .total-row { display: flex; justify-content: space-between; margin: 8px 0; }
            .grand-total { font-size: 20px; font-weight: bold; color: #4caf50; border-top: 2px solid #4caf50; padding-top: 10px; margin-top: 15px; }
            .terms-section { margin: 30px 0; }
            .terms-section h3 { color: #667eea; margin-bottom: 15px; }
            .terms-section ul { padding-left: 20px; }
            .terms-section li { margin-bottom: 8px; line-height: 1.5; }
            .signature-section { display: flex; justify-content: space-between; margin-top: 50px; }
            .signature-box { width: 200px; text-align: center; }
            .signature-line { border-bottom: 1px solid #333; height: 60px; margin-bottom: 10px; }
            /* Project Site Summary styles */
            .project-summary { display: grid; grid-template-columns: 1fr 2fr; align-items: start; gap: 24px; margin: 18px 4px 12px; page-break-inside: avoid; }
            .ps-left { display: flex; align-items: center; }
            .ps-bar { width: 6px; height: 28px; background: #1e62d0; border-radius: 3px; margin-right: 12px; }
            .ps-title { font-size: 22px; color: #1e62d0; font-weight: 600; }
            .ps-right { background: #e9f6ff; padding: 18px 18px; border-radius: 6px; }
            .ps-table { width: 100%; border-collapse: collapse; }
            .ps-table td { padding: 8px 6px; border-bottom: 1px solid rgba(0,0,0,0.15); }
            .ps-table tr:last-child td { border-bottom: none; }
            .ps-label { color: #46607a; }
            .ps-value { font-weight: 700; color: #111; text-align: right; }
            /* Page 3: Annual Generation + Environmental Impact */
            .section-title { display: flex; align-items: center; gap: 10px; color: #1e62d0; font-weight: 700; margin: 8px 4px 16px; }
            .section-title .bar { width: 6px; height: 22px; background: #1e62d0; border-radius: 3px; }
            .gen-grid { width: 100%; margin: 6px 4px 24px; }
            .gen-row { display: grid; grid-template-columns: 60px 1fr 80px; align-items: center; gap: 12px; margin: 6px 0; }
            .gen-bar-bg { background: #d7f4ff; height: 16px; border-radius: 8px; position: relative; }
            .gen-bar-fill { background: #82e0f8; height: 16px; border-radius: 8px; }
            .gen-value { font-size: 12px; color: #333; text-align: right; }
            .impact-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 16px; }
            .impact-card { background: #1e62d0; color: #fff; padding: 24px; border-radius: 8px; text-align: center; }
            .impact-title { font-size: 12px; opacity: 0.95; margin-top: 8px; }
            .impact-value { font-size: 22px; font-weight: 800; margin-top: 6px; }
            /* Page break to push rest of content to page 2 */
            .page-break {
                display: block;
                height: 0;
                page-break-after: always;
                break-after: page;
                -webkit-region-break-after: always;
                -webkit-column-break-after: always;
            }
            .page-start {
                page-break-before: always;
                break-before: page;
                -webkit-region-break-before: always;
                -webkit-column-break-before: always;
            }
            @media print {
                .page-break { page-break-after: always !important; break-after: page !important; }
                .page-start { page-break-before: always !important; break-before: page !important; }
            }
            @page { size: A4; margin: 10mm; }
        </style>
    </head>
    <body>
        <div class="quotation-container">
            <div class="header">
                <div class="header-left">
                    <div class="capacity">${quotationData.system.capacity || ''}</div>
                    <div class="divider"></div>
                    <div class="proposal-title">On-Grid Solar Proposal</div>
                    <div class="proposal-sub">Residential</div>
                </div>
                <div class="header-right">
                    <div class="for-label">For</div>
                    <div class="customer-name">${quotationData.customer?.name || ''}</div>
                    ${quotationData.customer?.city || quotationData.customer?.state ? `<div class="customer-loc">${[quotationData.customer?.city, quotationData.customer?.state].filter(Boolean).join(', ')}</div>` : ''}
                    <div class="valid-till">Valid till: ${new Date(quotationData.validTill).toLocaleDateString('en-IN')}</div>
                </div>
            </div>

            <!-- Project Site Summary section directly under banner -->
            <div class="project-summary">
                <div class="ps-left">
                    <div class="ps-bar"></div>
                    <div class="ps-title">Project Site Summary</div>
                </div>
                <div class="ps-right">
                    <table class="ps-table">
                        <tr>
                            <td class="ps-label">Project Capacity</td>
                            <td class="ps-value">${quotationData.system.capacity || '-'}</td>
                        </tr>
                        <tr>
                            <td class="ps-label">Project Type</td>
                            <td class="ps-value">${quotationData.system.projectType || 'On-Grid, Rooftop'}</td>
                        </tr>
                        <tr>
                            <td class="ps-label">Project Class</td>
                            <td class="ps-value">${quotationData.system.projectClass || 'Residential'}</td>
                        </tr>
                        <tr>
                            <td class="ps-label">DISCOM</td>
                            <td class="ps-value">${quotationData.system.discom || '-'}</td>
                        </tr>
                    </table>
                </div>
            </div>

            <div class="page-break"></div>

            <div class="info-section page-start">
                <div class="company-info">
                    <div class="info-title">FROM:</div>
                    <div><strong>${quotationData.company.name}</strong></div>
                    <div>${quotationData.company.address}</div>
                    <div>Phone: ${quotationData.company.phone}</div>
                    <div>Email: ${quotationData.company.email}</div>
                    <div>GST: ${quotationData.company.gst}</div>
                </div>
                <div class="customer-info">
                    <div class="info-title">TO:</div>
                    <div><strong>${quotationData.customer.name}</strong></div>
                    <div>${quotationData.customer.address}</div>
                    <div>Phone: ${quotationData.customer.phone}</div>
                    <div>Email: ${quotationData.customer.email}</div>
                </div>
            </div>

            <div class="quotation-details">
                <div><strong>Quotation No:</strong> ${quotationData.quotationNo}</div>
                <div><strong>Date:</strong> ${new Date(quotationData.date).toLocaleDateString('en-IN')}</div>
                <div><strong>Valid Till:</strong> ${new Date(quotationData.validTill).toLocaleDateString('en-IN')}</div>
                <div><strong>System Capacity:</strong> <span style="color: #4caf50; font-weight: bold;">${quotationData.system.capacity}</span></div>
            </div>

            <div class="system-specs">
                <h3>System Specifications</h3>
                <div class="specs-grid">
                    <div class="spec-item">
                        <div class="spec-label">Panel Type</div>
                        <div class="spec-value">${quotationData.system.panelType}</div>
                    </div>
                    <div class="spec-item">
                        <div class="spec-label">Panel Wattage</div>
                        <div class="spec-value">${quotationData.system.panelWattage}</div>
                    </div>
                    <div class="spec-item">
                        <div class="spec-label">Number of Panels</div>
                        <div class="spec-value">${quotationData.system.numberOfPanels}</div>
                    </div>
                    <div class="spec-item">
                        <div class="spec-label">Inverter Type</div>
                        <div class="spec-value">${quotationData.system.inverterType}</div>
                    </div>
                    <div class="spec-item">
                        <div class="spec-label">Roof Area Required</div>
                        <div class="spec-value">${quotationData.system.roofArea}</div>
                    </div>
                    <div class="spec-item">
                        <div class="spec-label">Est. Generation</div>
                        <div class="spec-value" style="color: #4caf50;">${quotationData.system.estimatedGeneration}</div>
                    </div>
                </div>
            </div>

            <table class="items-table">
                <thead>
                    <tr>
                        <th>Sr.</th>
                        <th>Item Description</th>
                        <th>Brand</th>
                        <th>Qty</th>
                        <th>Rate (₹)</th>
                        <th>Amount (₹)</th>
                        <th>GST</th>
                        <th>Total (₹)</th>
                    </tr>
                </thead>
                <tbody>
                    ${equipmentRows}
                    ${servicesRows}
                </tbody>
            </table>

            <div class="totals-section">
                <div class="total-row">
                    <span>Subtotal:</span>
                    <span>₹${subtotal.toLocaleString()}</span>
                </div>
                <div class="total-row">
                    <span>CGST (${quotationData.cgstRate || 0}%):</span>
                    <span>₹${cgst.toLocaleString()}</span>
                </div>
                <div class="total-row">
                    <span>SGST (${quotationData.sgstRate || 0}%):</span>
                    <span>₹${sgst.toLocaleString()}</span>
                </div>
                <div class="total-row">
                    <span>Total GST:</span>
                    <span>₹${(cgst + sgst).toLocaleString()}</span>
                </div>
                <div class="total-row grand-total">
                    <span>Grand Total:</span>
                    <span>₹${grandTotal.toLocaleString()}</span>
                </div>
            </div>

            <!-- Force new page (Page 3) -->
            <div class="page-break"></div>

            <!-- Page 3: Annual Generation and Environmental Impact -->
            <div class="page-start">
                <div class="section-title"><div class="bar"></div>Annual Generation</div>
                <div class="gen-grid">
                    ${(() => {
                        const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
                        const monthly = (quotationData.generation && quotationData.generation.monthly) || []
                        const fallback = [322,342,454,446,433,392,319,372,357,392,334,356]
                        const data = months.map((m,i) => ({ m, v: Number(monthly[i] ?? fallback[i]) }))
                        const max = Math.max(...data.map(d => d.v), 1)
                        return data.map(d => `
                            <div class="gen-row">
                                <div>${d.m}</div>
                                <div class="gen-bar-bg"><div class="gen-bar-fill" style="width:${(d.v/max*100).toFixed(0)}%"></div></div>
                                <div class="gen-value">${d.v} kWh</div>
                            </div>
                        `).join('')
                    })()}
                </div>

                <div class="section-title" style="margin-top:18px;"><div class="bar"></div>Environmental Impact</div>
                <div class="impact-row">
                    <div class="impact-card">
                        <div style="font-size:28px;">☁️</div>
                        <div class="impact-title">Carbon Dioxide Offset</div>
                        <div class="impact-value">${(quotationData.impact?.co2Tons ?? 84)} Tons</div>
                    </div>
                    <div class="impact-card">
                        <div style="font-size:28px;">🌳</div>
                        <div class="impact-title">Equivalent Trees Planted</div>
                        <div class="impact-value">${(quotationData.impact?.trees ?? 135)} Trees</div>
                    </div>
                </div>
            </div>

            <!-- Move Terms & Conditions to next page if needed -->
            <div class="page-break"></div>

            <div class="terms-section page-start">
                <h3>Terms & Conditions</h3>
                <ul>
                    ${quotationData.terms.map(term => `<li>${term}</li>`).join('')}
                </ul>
            </div>

            <div class="signature-section">
                <div class="signature-box">
                    <div class="signature-line"></div>
                    <div>Customer Signature</div>
                    <div><strong>${quotationData.customer.name}</strong></div>
                </div>
                <div class="signature-box">
                    <div class="signature-line"></div>
                    <div>Authorized Signatory</div>
                    <div><strong>${quotationData.company.name}</strong></div>
                </div>
            </div>
        </div>
    </body>
    </html>
    `
}

// Send housing quotation via email
export const sendHousingQuotationEmail = async (req, res) => {
    try {
        const { to, subject, message, quotationData, equipmentTotal, servicesTotal, subtotal, cgst, sgst, totalGst, grandTotal } = req.body

        // Generate PDF
        const htmlContent = generateHousingQuotationHTML(quotationData)
        const browser = await puppeteer.launch({ 
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        })
        const page = await browser.newPage()
        await page.setContent(htmlContent, { 
            waitUntil: ['networkidle0', 'domcontentloaded'],
            timeout: 30000
        })
        // Ensure print CSS (page breaks) are applied
        try { await page.emulateMediaType('print') } catch(_) {}
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' }
        })
        await browser.close()

        // Send email
        const transporter = nodemailer.createTransporter({
            host: 'smtp.gmail.com',
            port: 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER || 'shradha22899@gmail.com',
                pass: process.env.EMAIL_PASS || 'fuzd suym lzcg qrdl'
            }
        })

        const mailOptions = {
            from: `"${quotationData.company.name}" <${process.env.EMAIL_USER || 'shradha22899@gmail.com'}>`,
            to: to,
            subject: subject,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #667eea;">Quotation from ${quotationData.company.name}</h2>
                    <p>Dear ${quotationData.customer.name},</p>
                    <p>${message}</p>
                    
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
                        <h3>Quotation Summary</h3>
                        <p><strong>Quotation Number:</strong> ${quotationData.quotationNo}</p>
                        <p><strong>System Capacity:</strong> ${quotationData.system.capacity}</p>
                        <p><strong>Total Amount:</strong> ₹${grandTotal.toLocaleString()}</p>
                        <p><strong>Valid Until:</strong> ${new Date(quotationData.validTill).toLocaleDateString('en-IN')}</p>
                    </div>
                    
                    <p>📎 <strong>PDF Quotation is attached to this email</strong></p>
                    <p>Thank you for considering our solar solutions!</p>
                    <p>Best regards,<br>${quotationData.company.name}</p>
                </div>
            `,
            attachments: [{
                filename: `Solar_Quotation_${quotationData.quotationNo}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }]
        }

        await transporter.sendMail(mailOptions)

        res.status(200).json({
            success: true,
            message: 'Quotation sent successfully via email'
        })

    } catch (error) {
        console.error('Email sending error:', error)
        res.status(500).json({ success: false, message: error.message })
    }
}

// Generate email HTML
const generateQuotationEmailHTML = (quotation) => {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #667eea;">Quotation from MxPower Solar</h2>
        <p>Dear ${quotation.customer.name},</p>
        <p>Please find your quotation #${quotation.quotationNumber} attached as PDF.</p>
        
        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3>Quotation Summary</h3>
            <p><strong>Quotation Number:</strong> ${quotation.quotationNumber}</p>
            <p><strong>Total Amount:</strong> ₹${quotation.pricing.grandTotal}</p>
            <p><strong>Valid Until:</strong> ${new Date(quotation.validUntil).toLocaleDateString()}</p>
        </div>
        
        <p>📎 <strong>PDF Quotation is attached to this email</strong></p>
        <p>Thank you for considering our services!</p>
        <p>Best regards,<br>MxPower Solar Team</p>
    </div>
    `
}
