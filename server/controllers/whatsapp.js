import whatsappService from '../services/whatsappService.js'
import InvoiceModel from '../models/InvoiceModel.js'
import QuotationModel from '../models/QuotationModel.js'
import InstallationModel from '../models/InstallationModel.js'
import SettingsModel from '../models/SettingsModel.js'
import puppeteer from 'puppeteer'
import invoiceTemplate from '../documents/invoice.js'

// Send WhatsApp message
export const sendMessage = async (req, res) => {
    try {
        const { to, message } = req.body

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(to)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendTextMessage(validatedPhone, message)

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'WhatsApp message sent successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send WhatsApp message',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Send invoice via WhatsApp
export const sendInvoiceWhatsApp = async (req, res) => {
    try {
        const { to, message } = req.body
        const invoiceId = req.params.id

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const invoice = await InvoiceModel.findById(invoiceId)
            .populate('client', 'name email phone address')
            .populate('order', 'orderNumber items')

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            })
        }

        const settings = await SettingsModel.findOne() || {}

        // Generate PDF
        const pdfBuffer = await generateInvoicePDF(invoice, settings)

        const phoneNumber = to || invoice.client?.phone
        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(phoneNumber)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendInvoice(validatedPhone, invoice, pdfBuffer, settings)

        if (result.success) {
            // Update invoice sent history
            invoice.sentHistory.push({
                sentTo: validatedPhone,
                sentVia: 'whatsapp',
                sentAt: new Date(),
                sentBy: req.user?.id || 'system',
                messageId: result.documentMessageId
            })
            await invoice.save()

            res.status(200).json({
                success: true,
                message: 'Invoice sent via WhatsApp successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send invoice via WhatsApp',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Send quotation via WhatsApp
export const sendQuotationWhatsApp = async (req, res) => {
    try {
        const { to, message } = req.body
        const quotationId = req.params.id

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const quotation = await QuotationModel.findById(quotationId)
            .populate('customer', 'name email phone address')

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            })
        }

        const settings = await SettingsModel.findOne() || {}

        // Generate PDF (reuse quotation PDF generation logic)
        const pdfBuffer = await generateQuotationPDF(quotation, settings)

        const phoneNumber = to || quotation.customer?.phone
        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(phoneNumber)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendQuotation(validatedPhone, quotation, pdfBuffer, settings)

        if (result.success) {
            // Update quotation sent history
            quotation.sentHistory.push({
                sentTo: validatedPhone,
                sentVia: 'whatsapp',
                sentAt: new Date(),
                sentBy: req.user?.id || 'system',
                messageId: result.documentMessageId
            })
            await quotation.save()

            res.status(200).json({
                success: true,
                message: 'Quotation sent via WhatsApp successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send quotation via WhatsApp',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Send payment reminder via WhatsApp
export const sendPaymentReminderWhatsApp = async (req, res) => {
    try {
        const { to } = req.body
        const invoiceId = req.params.id

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const invoice = await InvoiceModel.findById(invoiceId)
            .populate('client', 'name email phone address')

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: 'Invoice not found'
            })
        }

        const settings = await SettingsModel.findOne() || {}

        const phoneNumber = to || invoice.client?.phone
        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(phoneNumber)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendPaymentReminder(validatedPhone, invoice, settings)

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'Payment reminder sent via WhatsApp successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send payment reminder via WhatsApp',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Send installation update via WhatsApp
export const sendInstallationUpdateWhatsApp = async (req, res) => {
    try {
        const { to } = req.body
        const installationId = req.params.id

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const installation = await InstallationModel.findById(installationId)
            .populate('customer', 'name email phone address')

        if (!installation) {
            return res.status(404).json({
                success: false,
                message: 'Installation not found'
            })
        }

        const settings = await SettingsModel.findOne() || {}

        const phoneNumber = to || installation.customer?.phone
        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(phoneNumber)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendInstallationUpdate(validatedPhone, installation, settings)

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'Installation update sent via WhatsApp successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send installation update via WhatsApp',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Send template message
export const sendTemplateMessage = async (req, res) => {
    try {
        const { to, templateName, parameters = [], languageCode = 'en' } = req.body

        if (!whatsappService.isConfigured()) {
            return res.status(400).json({
                success: false,
                message: 'WhatsApp is not configured. Please check your settings.'
            })
        }

        const validatedPhone = whatsappService.validatePhoneNumber(to)
        if (!validatedPhone) {
            return res.status(400).json({
                success: false,
                message: 'Invalid phone number format'
            })
        }

        const result = await whatsappService.sendTemplateMessage(validatedPhone, templateName, languageCode, parameters)

        if (result.success) {
            res.status(200).json({
                success: true,
                message: 'Template message sent via WhatsApp successfully',
                data: result
            })
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to send template message via WhatsApp',
                error: result.error
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Get WhatsApp configuration status
export const getWhatsAppStatus = async (req, res) => {
    try {
        const isConfigured = whatsappService.isConfigured()
        const settings = await SettingsModel.findOne() || {}

        res.status(200).json({
            success: true,
            data: {
                isConfigured,
                hasPhoneNumberId: !!whatsappService.phoneNumberId,
                hasAccessToken: !!whatsappService.accessToken,
                hasBusinessAccountId: !!whatsappService.businessAccountId,
                settings: settings.whatsapp || {}
            }
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

// Helper function to generate invoice PDF
const generateInvoicePDF = async (invoice, settings) => {
    const browser = await puppeteer.launch({ headless: true })
    const page = await browser.newPage()
    
    const html = invoiceTemplate(invoice, settings)
    
    await page.setContent(html, { waitUntil: 'networkidle0' })
    
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
            top: '20px',
            right: '20px',
            bottom: '20px',
            left: '20px'
        }
    })
    
    await browser.close()
    return pdfBuffer
}

// Helper function to generate quotation PDF (similar to invoice)
const generateQuotationPDF = async (quotation, settings) => {
    const browser = await puppeteer.launch({ headless: true })
    const page = await browser.newPage()
    
    // Create quotation HTML template (similar to invoice template)
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Quotation ${quotation.quotationNumber}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
                .header { text-align: center; margin-bottom: 30px; }
                .company-info { margin-bottom: 20px; }
                .quotation-details { margin-bottom: 20px; }
                .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                .items-table th { background-color: #f2f2f2; }
                .total-section { text-align: right; margin-top: 20px; }
                .footer { margin-top: 30px; text-align: center; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>QUOTATION</h1>
                <h2>${settings.company?.name || 'Your Company'}</h2>
            </div>
            
            <div class="company-info">
                <p><strong>Address:</strong> ${settings.company?.address || ''}</p>
                <p><strong>Phone:</strong> ${settings.company?.phone || ''}</p>
                <p><strong>Email:</strong> ${settings.company?.email || ''}</p>
            </div>
            
            <div class="quotation-details">
                <p><strong>Quotation Number:</strong> ${quotation.quotationNumber}</p>
                <p><strong>Date:</strong> ${new Date(quotation.createdAt).toLocaleDateString('en-IN')}</p>
                <p><strong>Valid Until:</strong> ${new Date(quotation.validUntil).toLocaleDateString('en-IN')}</p>
                <p><strong>Customer:</strong> ${quotation.customer?.name || ''}</p>
            </div>
            
            <table class="items-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Rate</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${quotation.items?.map(item => `
                        <tr>
                            <td>${item.description}</td>
                            <td>${item.quantity}</td>
                            <td>₹${item.rate}</td>
                            <td>₹${item.quantity * item.rate}</td>
                        </tr>
                    `).join('') || ''}
                </tbody>
            </table>
            
            <div class="total-section">
                <p><strong>Total: ₹${quotation.total}</strong></p>
            </div>
            
            <div class="footer">
                <p>Thank you for your interest in our solar solutions!</p>
            </div>
        </body>
        </html>
    `
    
    await page.setContent(html, { waitUntil: 'networkidle0' })
    
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
            top: '20px',
            right: '20px',
            bottom: '20px',
            left: '20px'
        }
    })
    
    await browser.close()
    return pdfBuffer
}
