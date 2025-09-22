

import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import nodemailer from 'nodemailer'
import pdf from 'html-pdf'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import { initializeDefaultRoles } from './controllers/userManagement.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

import invoiceRoutes from './routes/invoices.js'
import clientRoutes from './routes/clients.js'
import userRoutes from './routes/userRoutes.js'
import emailRoutes from './routes/email.js'
import dealerPricingRoutes from './routes/dealerPricing.js'
import quotationRoutes from './routes/quotation.js'
import whatsappRoutes from './routes/whatsapp.js'
import quotationHistoryRoutes from './routes/quotationHistory.js'
import invoicePdfRoutes from './routes/invoicePdf.js'
import documentRoutes from './routes/documents.js'

// New comprehensive routes
import dashboardRoutes from './routes/dashboard.js'
import productRoutes from './routes/products.js'
import orderRoutes from './routes/orders.js'
import quotationsRoutes from './routes/quotations.js'
import paymentRoutes from './routes/payments.js'
import installationRoutes from './routes/installations.js'
import serviceRoutes from './routes/services.js'
import siteSurveyRoutes from './routes/siteSurveys.js'
import expenseRoutes from './routes/expenses.js'
import settingsRoutes from './routes/settings.js'
import customerRoutes from './routes/customers.js'
import reportRoutes from './routes/reports.js'
import userManagementRoutes from './routes/userManagement.js'
import dealerRoutes from './routes/dealers.js'
import profile from './routes/profile.js'
import pdfTemplate from './documents/index.js'
// import invoiceTemplate from './documents/invoice.js'
import emailTemplate from './documents/email.js'

const app = express()
dotenv.config()

app.use((express.json({ limit: "30mb", extended: true})))
app.use((express.urlencoded({ limit: "30mb", extended: true})))
app.use((cors()))

app.use('/api/invoices', invoiceRoutes)
app.use('/clients', clientRoutes)
app.use('/users', userRoutes)
app.use('/profiles', profile)
app.use('/api/email', emailRoutes)
app.use('/api/quotation', quotationRoutes)
app.use('/api/whatsapp', whatsappRoutes)
app.use('/api/quotation-history', quotationHistoryRoutes)
app.use('/api/documents', documentRoutes)
app.use('/dealer-pricing', dealerPricingRoutes)
// Modern invoice PDF (matching quotation style)
app.use('/api/invoice-pdf', invoicePdfRoutes)

// New comprehensive API routes
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/quotations', quotationsRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/installations', installationRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/site-surveys', siteSurveyRoutes)
app.use('/api/expenses', expenseRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/customers', customerRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/user-management', userManagementRoutes)
app.use('/api/dealers', dealerRoutes)

// NODEMAILER TRANSPORT FOR SENDING INVOICE VIA EMAIL - use environment variables in production
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'shradha22899@gmail.com',
        pass: 'fuzd suym lzcg qrdl' // Gmail App Password
    }
});

import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';

var options = { format: 'A4' };
//SEND PDF INVOICE VIA EMAIL - With PDF attachment
app.post('/send-pdf', async (req, res) => {
    const { email, company } = req.body
    
    // Resolve logo: prefer provided URL, else try public/adroit.png; embed as base64 for Puppeteer
    let logoUrl = req.body?.companyLogo || ''
    try {
        if (!logoUrl) {
            const candidates = [
                path.resolve(process.cwd(), 'client/public/icons/adroit.png'),
                path.resolve(process.cwd(), 'client/public/adroit.png'),
                path.resolve(process.cwd(), '../client/public/icons/adroit.png'),
                path.resolve(process.cwd(), '../client/public/adroit.png')
            ];
            const filePath = candidates.find(p => fs.existsSync(p)) || null;
            if (filePath) {
                const buf = fs.readFileSync(filePath);
                const b64 = Buffer.from(buf).toString('base64');
                logoUrl = `data:image/png;base64,${b64}`;
            }
        }
    } catch {}

    // Create complete HTML invoice template matching UI design
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Invoice</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Arial', sans-serif; background: #f8f9fa; padding: 20px; }
            .invoice-container { max-width: 800px; margin: 0 auto; background: white; box-shadow: 0 0 10px rgba(0,0,0,0.1); }

            /* Top header with logo + gradient banner (matching quotation style) */
            .top-header { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
            .logo-box { width: 78px; height: 54px; border-radius: 8px; border: 1px solid #e0e0e0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
            .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
            .logo-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555; font-size: 14px; }
            .title-banner { flex: 1; text-align: center; padding: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px; }
            .title-banner h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; }
            .title-banner p { margin: 4px 0 0 0; font-size: 12px; opacity: 0.95; }
            
            /* Invoice Details Section */
            .invoice-details { padding: 20px; border-bottom: 1px solid #e9ecef; }
            .details-header { font-weight: bold; font-size: 16px; margin-bottom: 15px; }
            .details-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
            .details-row span { font-size: 14px; }
            .gst-info { margin-top: 10px; font-size: 12px; color: #666; }
            
            /* FROM and BILL TO Section */
            .parties-section { display: flex; padding: 20px; border-bottom: 1px solid #e9ecef; }
            .from-section, .bill-section { flex: 1; }
            .bill-section { margin-left: 40px; }
            .section-title { font-weight: bold; font-size: 14px; margin-bottom: 10px; color: #333; }
            .party-info { font-size: 13px; line-height: 1.5; color: #555; }
            .party-name { font-weight: bold; color: #333; margin-bottom: 5px; }
            
            /* Items Table */
            .items-section { padding: 20px; }
            .items-title { font-weight: bold; font-size: 16px; margin-bottom: 15px; }
            .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .items-table th { background: #f8f9fa; padding: 12px 8px; text-align: left; font-weight: bold; font-size: 12px; border: 1px solid #dee2e6; }
            .items-table td { padding: 12px 8px; font-size: 12px; border: 1px solid #dee2e6; }
            .items-table .text-right { text-align: right; }
            .items-table .text-center { text-align: center; }
            .no-items { text-align: center; color: #666; font-style: italic; }
            
            /* Amount Summary */
            .amount-summary { background: #f8f9fa; padding: 15px; margin: 20px 0; }
            .summary-title { font-weight: bold; color: #4a90e2; margin-bottom: 10px; }
            .summary-row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 14px; }
            .grand-total { font-weight: bold; font-size: 16px; color: #333; border-top: 1px solid #dee2e6; padding-top: 8px; margin-top: 8px; }
            
            /* Bank Details */
            .bank-details { background: #fff3cd; padding: 15px; margin: 20px 0; }
            .bank-title { font-weight: bold; color: #856404; margin-bottom: 10px; }
            .bank-info { font-size: 12px; color: #856404; line-height: 1.5; }
            
            /* Footer */
            .invoice-footer { text-align: center; padding: 20px; font-size: 12px; color: #666; border-top: 1px solid #e9ecef; }
        </style>
    </head>
    <body>
        <div class="invoice-container">
            <!-- Top header: Logo + Gradient Banner with INVOICE title -->
            <div class="top-header">
                <div class="logo-box">
                    ${logoUrl ? `<img src="${logoUrl}" alt="Logo" />` : `<div class="logo-fallback">${(req.body.companyName || 'LOGO').split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()}</div>`}
                </div>
                <div class="title-banner">
                    <h1>INVOICE</h1>
                    <p>Clean Energy Solutions for Your Home</p>
                </div>
            </div>

            <!-- Invoice Details -->
            <div class="invoice-details">
                <div class="details-header">Invoice Details</div>
                <div class="details-row">
                    <span><strong>Invoice No:</strong> ${req.body.invoiceNumber || req.body.id || 'ADR-11'}</span>
                    <span><strong>Date:</strong> ${req.body.invoiceDate || new Date().toLocaleDateString('en-GB')}</span>
                    <span><strong>GST No:</strong> ${req.body.companyGST || '27AABCA1234M1Z5'}</span>
                </div>
            </div>

            <!-- FROM and BILL TO Section -->
            <div class="parties-section">
                <div class="from-section">
                    <div class="section-title">FROM:</div>
                    <div class="party-info">
                        <div class="party-name">${req.body.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
                        <div>${req.body.companyAddress || '123 Solar Street, Green Energy Complex'}</div>
                        <div>${req.body.companyCity || 'Mumbai, Maharashtra - 400001'}</div>
                        <div>Phone: ${req.body.companyPhone || '+91 98765 43210'}</div>
                        <div>Email: ${req.body.companyEmail || 'shradha22899@gmail.com'}</div>
                        <div>GST: ${req.body.companyGST || '27AABCA1234M1Z5'}</div>
                    </div>
                </div>
                <div class="bill-section">
                    <div class="section-title">BILL TO:</div>
                    <div class="party-info">
                        <div class="party-name">${req.body.buyerName || req.body.name || 'N/A'}</div>
                        <div>${req.body.buyerAddress || req.body.address || 'N/A'}</div>
                        <div>Phone: ${req.body.buyerPhone || 'N/A'}</div>
                        <div>Email: ${req.body.buyerEmail || 'N/A'}</div>
                    </div>
                </div>
            </div>

            <!-- Items Section -->
            <div class="items-section">
                <div class="items-title">Items</div>
                <table class="items-table">
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th>HSN/SAC</th>
                            <th class="text-center">Qty</th>
                            <th class="text-center">Unit</th>
                            <th class="text-right">Rate (₹)</th>
                            <th class="text-right">Amount (₹)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${req.body.items && req.body.items.length > 0 ? req.body.items.map((item, index) => `
                            <tr>
                                <td>${item.itemName || item.description || 'Item ' + (index + 1)}</td>
                                <td class="text-center">${item.hsn || item.hsnSac || ''}</td>
                                <td class="text-center">${item.quantity || 0}</td>
                                <td class="text-center">${item.unit || 'Nos'}</td>
                                <td class="text-right">${parseFloat(item.unitPrice || item.rate || 0).toFixed(2)}</td>
                                <td class="text-right">${((item.quantity || 0) * (item.unitPrice || item.rate || 0)).toFixed(2)}</td>
                            </tr>
                        `).join('') : `
                            <tr>
                                <td colspan="6" class="no-items">No Items</td>
                            </tr>
                        `}
                    </tbody>
                </table>

                <!-- Bottom Layout with Amount Summary on Right -->
                <div style="display: flex; justify-content: space-between; margin: 20px 0;">
                    <!-- Left Side - Bank Details -->
                    <div style="flex: 1; margin-right: 40px;">
                        <div style="margin-bottom: 20px;">
                            <div style="font-weight: bold; margin-bottom: 10px;">Pay To:</div>
                            <div style="font-size: 14px; line-height: 1.5;">
                                <div>Bank Name: ${req.body.bankName || '_________________'}</div>
                                <div>Bank Account No: ${req.body.bankAccount || '_________________'}</div>
                                <div>Bank IFSC: ${req.body.bankIFSC || '_________________'}</div>
                                <div>Account Holder: ${req.body.accountHolder || '_________________'}</div>
                            </div>
                        </div>
                        
                        <!-- Amount in Words -->
                        <div style="margin: 20px 0;">
                            <div style="font-weight: bold; margin-bottom: 8px;">Invoice Amount in Words:</div>
                            <div style="font-size: 14px;">${req.body.amountInWords || 'Zero'}</div>
                        </div>

                        <!-- Terms & Conditions -->
                        <div style="margin: 20px 0;">
                            <div style="font-weight: bold; margin-bottom: 8px;">Terms & Conditions:</div>
                            <div style="font-size: 12px; line-height: 1.4;">${req.body.termsConditions || 'All disputes are subjected to Bareilly jurisdiction only.'}</div>
                        </div>
                    </div>
                    
                    <!-- Right Side - Amount Summary and Stamp -->
                    <div style="width: 300px;">
                        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                            <tr>
                                <td style="border: 1px solid #dee2e6; padding: 8px; background: #f8f9fa; font-weight: bold;">Subtotal</td>
                                <td style="border: 1px solid #dee2e6; padding: 8px; text-align: right;">₹${parseFloat(req.body.subTotal || 0).toFixed(2)}</td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #dee2e6; padding: 8px; background: #f8f9fa; font-weight: bold;">CGST</td>
                                <td style="border: 1px solid #dee2e6; padding: 8px; text-align: right;">₹${parseFloat(req.body.cgst || 0).toFixed(2)}</td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #dee2e6; padding: 8px; background: #f8f9fa; font-weight: bold;">SGST</td>
                                <td style="border: 1px solid #dee2e6; padding: 8px; text-align: right;">₹${parseFloat(req.body.sgst || 0).toFixed(2)}</td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #dee2e6; padding: 8px; background: #f8f9fa; font-weight: bold;">IGST</td>
                                <td style="border: 1px solid #dee2e6; padding: 8px; text-align: right;">₹${parseFloat(req.body.igst || 0).toFixed(2)}</td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #dee2e6; padding: 8px; background: #f8f9fa; font-weight: bold; font-size: 16px;">Grand Total</td>
                                <td style="border: 1px solid #dee2e6; padding: 8px; text-align: right; font-weight: bold; font-size: 16px;">₹${parseFloat(req.body.grandTotal || req.body.total || 0).toFixed(2)}</td>
                            </tr>
                        </table>
                        
                        <!-- Stamp Section on Right Side -->
                        <div style="text-align: center;">
                            <div style="border: 1px dashed #ccc; height: 80px; width: 200px; margin: 0 auto 10px auto; display: flex; align-items: center; justify-content: center; color: #999; font-size: 12px;">Stamp Here</div>
                            <div style="font-weight: bold; font-size: 12px;">Company Seal / Stamp</div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Footer -->
            <div class="invoice-footer">
                This is a computer generated invoice
            </div>
        </div>
    </body>
    </html>
    `;

    try {
        // Generate PDF using Puppeteer with better configuration
        const browser = await puppeteer.launch({ 
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        const page = await browser.newPage();
        
        // Set viewport and content
        await page.setViewport({ width: 1200, height: 800 });
        await page.setContent(htmlContent, { 
            waitUntil: ['networkidle0', 'domcontentloaded'],
            timeout: 30000
        });
        
        // Generate PDF with better settings
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            preferCSSPageSize: true,
            displayHeaderFooter: false,
            margin: {
                top: '10mm',
                right: '10mm', 
                bottom: '10mm',
                left: '10mm'
            }
        });
        
        await browser.close();

        console.log('PDF generated successfully, size:', pdfBuffer.length, 'bytes');

        // Send email with both HTML content and PDF attachment
        const mailOptions = {
            from: `"Solar Installation System" <shradha22899@gmail.com>`,
            to: `${email}`,
            replyTo: `shradha22899@gmail.com`,
            subject: `Tax Invoice #${req.body.id} - Solar Installation System`,
            text: `Please find your Tax Invoice attached as PDF.`,
            html: `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Tax Invoice from ${req.body.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Arial', sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }
            .email-container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
            
            /* Professional Header */
            .email-header { background: linear-gradient(135deg, #2c3e50 0%, #3498db 100%); color: white; padding: 30px; text-align: center; }
            .email-header h1 { font-size: 28px; font-weight: bold; margin-bottom: 8px; letter-spacing: 1px; }
            .company-name { font-size: 16px; font-weight: 300; opacity: 0.9; }
            
            /* Content Section */
            .email-content { padding: 30px; }
            .greeting { font-size: 18px; color: #2c3e50; margin-bottom: 20px; font-weight: 500; }
            .message { font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 25px; }
            
            /* Invoice Details Card */
            .invoice-card { background: #f8f9fa; border-radius: 8px; padding: 25px; margin: 25px 0; border-left: 4px solid #3498db; box-shadow: 0 2px 5px rgba(0,0,0,0.05); }
            .card-title { font-size: 20px; font-weight: bold; color: #2c3e50; margin-bottom: 20px; display: flex; align-items: center; }
            .card-title::before { content: "📄"; margin-right: 12px; font-size: 24px; }
            
            .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .detail-item { background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .detail-label { font-size: 12px; color: #7f8c8d; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
            .detail-value { font-size: 16px; font-weight: 600; color: #2c3e50; }
            
            /* Items Table Styling */
            .items-section { margin: 30px 0; }
            .items-title { font-size: 20px; color: #2c3e50; margin-bottom: 15px; font-weight: 600; text-align: center; }
            .items-table { width: 100%; border-collapse: collapse; background: white; border: 2px solid #2c3e50; font-size: 12px; }
            .items-table th { background: linear-gradient(135deg, #34495e, #2c3e50); color: white; padding: 10px 8px; font-weight: 600; font-size: 12px; border: 1px solid #2c3e50; }
            .items-table td { padding: 10px 8px; border: 1px solid #dee2e6; font-size: 12px; vertical-align: middle; }
            .items-table tbody tr:nth-child(even) { background: #f8f9fa; }
            .items-table tbody tr:hover { background: #e3f2fd; }
            
            /* Amount Highlight */
            .amount-highlight { background: linear-gradient(135deg, #27ae60, #2ecc71); color: white; padding: 25px; border-radius: 10px; text-align: center; margin: 30px 0; box-shadow: 0 4px 15px rgba(46, 204, 113, 0.3); }
            .amount-label { font-size: 14px; opacity: 0.9; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; }
            .amount-value { font-size: 32px; font-weight: bold; }
            
            /* Attachment Notice */
            .attachment-notice { background: linear-gradient(135deg, #e3f2fd, #bbdefb); border: 2px solid #2196f3; border-radius: 10px; padding: 20px; margin: 25px 0; text-align: center; }
            .attachment-notice::before { content: "📎"; font-size: 24px; margin-right: 12px; }
            .attachment-text { font-weight: bold; color: #1976d2; font-size: 16px; }
            
            /* Action Button */
            .action-button { display: inline-block; background: linear-gradient(135deg, #3498db, #2980b9); color: white; padding: 12px 25px; text-decoration: none; border-radius: 25px; font-weight: 600; font-size: 14px; transition: transform 0.2s; }
            .action-button:hover { transform: translateY(-2px); box-shadow: 0 4px 15px rgba(52, 152, 219, 0.3); }
            
            /* Footer */
            .email-footer { background: #2c3e50; color: white; padding: 25px; text-align: center; }
            .footer-text { color: #ecf0f1; font-size: 14px; line-height: 1.6; }
            .company-info { margin-top: 15px; font-size: 12px; color: #bdc3c7; }
            
            /* Print Optimization */
            @media print {
                body { background: white; }
                .email-container { border: none; box-shadow: none; }
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <!-- Header matching invoice design -->
            <div class="email-header">
                <h1>TAX INVOICE</h1>
                <div class="company-name">${req.body.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
            </div>
            
            <!-- Email Content -->
            <div class="email-content">
                <div class="greeting">Dear ${req.body.buyerName || req.body.name || 'Valued Customer'},</div>
                
                <div class="message">
                    Thank you for choosing our solar energy solutions! We're pleased to provide you with your tax invoice. 
                    Your investment in renewable energy is contributing to a sustainable future.
                </div>
                
                <!-- Invoice Details Card -->
                <div class="invoice-card">
                    <div class="card-title">Invoice Summary</div>
                    
                    <div class="invoice-details">
                        <div class="detail-item">
                            <span class="detail-label">Invoice Number:</span>
                            <span class="detail-value">${req.body.invoiceNumber || req.body.id || 'ADR-11'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Date:</span>
                            <span class="detail-value">${req.body.invoiceDate || new Date().toLocaleDateString('en-GB')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Customer:</span>
                            <span class="detail-value">${req.body.buyerName || req.body.name || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">GST Number:</span>
                            <span class="detail-value">${req.body.companyGST || '27AABCA1234M1Z5'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Professional Invoice Table -->
                <div class="items-section">
                    <h3 class="items-title">📋 INVOICE DETAILS</h3>
                    
                    <!-- Items Table -->
                    <table class="items-table" style="margin-bottom: 0;">
                        <thead>
                            <tr>
                                <th style="width: 5%; text-align: center;">Sl</th>
                                <th style="width: 40%; text-align: left;">Description of Goods</th>
                                <th style="width: 10%; text-align: center;">HSN/SAC</th>
                                <th style="width: 8%; text-align: center;">Qty</th>
                                <th style="width: 8%; text-align: center;">Rate</th>
                                <th style="width: 8%; text-align: center;">Per</th>
                                <th style="width: 10%; text-align: right;">Amount</th>
                                <th style="width: 6%; text-align: center;">GST</th>
                                <th style="width: 5%; text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(req.body.items && req.body.items.length > 0) ? req.body.items.map((item, index) => `
                                <tr>
                                    <td style="text-align: center;">${index + 1}</td>
                                    <td>${item.description || item.name || item.itemName || 'Solar Panel System'}</td>
                                    <td style="text-align: center;">${item.hsn || 'N/A'}</td>
                                    <td style="text-align: center;">${item.quantity || item.qty || 1}</td>
                                    <td style="text-align: center;">₹${(item.rate || item.price || item.unitPrice || 0).toFixed(2)}</td>
                                    <td style="text-align: center;">${item.unit || 'KW'}</td>
                                    <td style="text-align: right;">₹${((item.quantity || item.qty || 1) * (item.rate || item.price || item.unitPrice || 0)).toFixed(2)}</td>
                                    <td style="text-align: center;">0.00 (%)</td>
                                    <td style="text-align: right;">₹${((item.quantity || item.qty || 1) * (item.rate || item.price || item.unitPrice || 0)).toFixed(2)}</td>
                                </tr>
                            `).join('') : 
                            (req.body.invoiceData && req.body.invoiceData.items && req.body.invoiceData.items.length > 0) ? req.body.invoiceData.items.map((item, index) => `
                                <tr>
                                    <td style="text-align: center;">${index + 1}</td>
                                    <td>${item.description || item.name || item.itemName || 'Solar Panel System'}</td>
                                    <td style="text-align: center;">${item.hsn || 'N/A'}</td>
                                    <td style="text-align: center;">${item.quantity || item.qty || 1}</td>
                                    <td style="text-align: center;">₹${(item.rate || item.price || item.unitPrice || 0).toFixed(2)}</td>
                                    <td style="text-align: center;">${item.unit || 'KW'}</td>
                                    <td style="text-align: right;">₹${((item.quantity || item.qty || 1) * (item.rate || item.price || item.unitPrice || 0)).toFixed(2)}</td>
                                    <td style="text-align: center;">0.00 (%)</td>
                                    <td style="text-align: right;">₹${((item.quantity || item.qty || 1) * (item.rate || item.price || item.unitPrice || 0)).toFixed(2)}</td>
                                </tr>
                            `).join('') : `
                                <tr>
                                    <td style="text-align: center;">1</td>
                                    <td>Solar Panel System</td>
                                    <td style="text-align: center;">N/A</td>
                                    <td style="text-align: center;">1</td>
                                    <td style="text-align: center;">₹${parseFloat(req.body.subTotal || req.body.total || 0).toFixed(2)}</td>
                                    <td style="text-align: center;">KW</td>
                                    <td style="text-align: right;">₹${parseFloat(req.body.subTotal || req.body.total || 0).toFixed(2)}</td>
                                    <td style="text-align: center;">0.00 (%)</td>
                                    <td style="text-align: right;">₹${parseFloat(req.body.subTotal || req.body.total || 0).toFixed(2)}</td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                    
                    <!-- Totals Section -->
                    <table class="items-table" style="margin-top: 0; border-top: none;">
                        <tbody>
                            <tr style="background: #f8f9fa;">
                                <td colspan="6" style="text-align: right; font-weight: bold; padding: 12px;">Subtotal:</td>
                                <td style="text-align: right; font-weight: bold; padding: 12px;">₹${parseFloat(req.body.subTotal || req.body.subtotal || 0).toFixed(2)}</td>
                                <td colspan="2"></td>
                            </tr>
                            <tr style="background: #f8f9fa;">
                                <td colspan="6" style="text-align: right; font-weight: bold; padding: 12px;">CGST:</td>
                                <td style="text-align: right; font-weight: bold; padding: 12px;">₹${parseFloat(req.body.cgst || 0).toFixed(2)}</td>
                                <td colspan="2"></td>
                            </tr>
                            <tr style="background: #f8f9fa;">
                                <td colspan="6" style="text-align: right; font-weight: bold; padding: 12px;">SGST:</td>
                                <td style="text-align: right; font-weight: bold; padding: 12px;">₹${parseFloat(req.body.sgst || 0).toFixed(2)}</td>
                                <td colspan="2"></td>
                            </tr>
                            <tr style="background: #f8f9fa;">
                                <td colspan="6" style="text-align: right; font-weight: bold; padding: 12px;">IGST:</td>
                                <td style="text-align: right; font-weight: bold; padding: 12px;">₹${parseFloat(req.body.igst || 0).toFixed(2)}</td>
                                <td colspan="2"></td>
                            </tr>
                            <tr style="background: #2c3e50; color: white;">
                                <td colspan="6" style="text-align: right; font-weight: bold; padding: 15px; font-size: 16px;">Grand Total:</td>
                                <td style="text-align: right; font-weight: bold; padding: 15px; font-size: 16px;">₹${parseFloat(req.body.grandTotal || req.body.total || 0).toFixed(2)}</td>
                                <td colspan="2"></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                
                <!-- Amount Highlight -->
                <div class="amount-highlight">
                    <div class="amount-label">Total Invoice Amount</div>
                    <div class="amount-value">₹${parseFloat(req.body.grandTotal || req.body.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                </div>
                
                <!-- Attachment Notice -->
                <div class="attachment-notice">
                    <div class="attachment-text">Complete PDF Invoice is attached to this email</div>
                </div>
                
                <div class="message">
                    The attached PDF contains detailed information including itemized charges, GST breakdown, 
                    bank details for payment, and terms & conditions. Please review the document carefully.
                </div>
                
                <!-- Professional Bottom Section -->
                <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 30px; margin: 30px 0;">
                    <!-- Left Side - Amount in Words & Terms -->
                    <div>
                        <div style="background: linear-gradient(135deg, #f8f9fa, #e9ecef); border-radius: 10px; padding: 20px; border-left: 4px solid #3498db; margin-bottom: 20px; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                            <div style="font-weight: bold; margin-bottom: 10px; color: #2c3e50; font-size: 16px; display: flex; align-items: center;">
                                <span style="margin-right: 8px;">💬</span> Amount in Words
                            </div>
                            <div style="font-size: 14px; color: #34495e; font-style: italic; line-height: 1.4;">${req.body.amountInWords || 'Amount in words will appear here'}</div>
                        </div>
                        
                        <div style="background: linear-gradient(135deg, #f8f9fa, #e9ecef); border-radius: 10px; padding: 20px; border-left: 4px solid #e74c3c; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                            <div style="font-weight: bold; margin-bottom: 10px; color: #2c3e50; font-size: 16px; display: flex; align-items: center;">
                                <span style="margin-right: 8px;">📋</span> Terms & Conditions
                            </div>
                            <div style="font-size: 13px; color: #34495e; line-height: 1.5;">${req.body.termsConditions || 'All disputes are subjected to Bareilly jurisdiction only.'}</div>
                        </div>
                    </div>
                    
                    <!-- Right Side - Company Stamp & Contact -->
                    <div style="text-align: center;">
                        <div style="background: white; border: 2px dashed #3498db; height: 120px; border-radius: 10px; margin-bottom: 15px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #7f8c8d; font-size: 12px; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                            <div style="font-size: 24px; margin-bottom: 5px;">🏢</div>
                            <div style="font-weight: 600;">Company Seal</div>
                            <div>& Signature</div>
                        </div>
                        <div style="font-weight: bold; font-size: 14px; color: #2c3e50; margin-bottom: 5px;">Authorized Signatory</div>
                        <div style="font-size: 12px; color: #7f8c8d; margin-bottom: 15px;">${req.body.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
                        
                        <!-- Contact Support Button -->
                        <a href="mailto:${req.body.companyEmail || 'shradha22899@gmail.com'}" class="action-button">
                            📧 Contact Support
                        </a>
                    </div>
                </div>
            </div>
            
            <!-- Footer -->
            <div class="email-footer">
                <div class="footer-text">
                    <strong>Thank you for your business!</strong><br>
                    This is an automated email from our billing system.
                </div>
                <div class="company-info">
                    ${req.body.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}<br>
                    ${req.body.companyAddress || '123 Solar Street, Green Energy Complex'}<br>
                    ${req.body.companyCity || 'Mumbai, Maharashtra - 400001'}<br>
                    Email: ${req.body.companyEmail || 'shradha22899@gmail.com'} | Phone: ${req.body.companyPhone || '+91 98765 43210'}
                </div>
            </div>
        </div>
    </body>
    </html>
            `,
            attachments: [
                {
                    filename: `Tax_Invoice_${req.body.id || 'INV'}.pdf`,
                    content: pdfBuffer,
                    contentType: 'application/pdf',
                    disposition: 'attachment'
                }
            ]
        };

        transporter.sendMail(mailOptions, (mailErr, info) => {
            if(mailErr) {
                console.error('Email sending error:', mailErr);
                return res.status(500).json({ success: false, error: mailErr.message });
            }
            console.log('✅ Email sent successfully with PDF attachment!');
            console.log('Message ID:', info.messageId);
            console.log('PDF attachment size:', pdfBuffer.length, 'bytes');
            res.status(200).json({ 
                success: true, 
                message: 'Invoice sent successfully with PDF attachment', 
                messageId: info.messageId,
                pdfSize: pdfBuffer.length
            });
        });

    } catch (error) {
        console.error('❌ PDF generation error:', error);
        res.status(500).json({ success: false, error: 'Failed to generate PDF: ' + error.message });
    }
});


//Problems downloading and sending invoice
// npm install html-pdf -g
// npm link html-pdf
// npm link phantomjs-prebuilt

//CREATE AND SEND PDF INVOICE
app.post('/create-pdf', (req, res) => {
    pdf.create(pdfTemplate(req.body), {}).toFile('invoice.pdf', (err) => {
        if(err) {
            res.send(Promise.reject());
        }
        res.send(Promise.resolve());
    });
});

//SEND PDF INVOICE
app.get('/fetch-pdf', (req, res) => {
     res.sendFile(`${__dirname}/invoice.pdf`)
})


app.get('/', (req, res) => {
    res.send('SERVER IS RUNNING')
  })

// Test endpoint to create admin user
app.post('/create-admin', async (req, res) => {
    try {
        const User = (await import('./models/userModel.js')).default
        const UserRoleModel = (await import('./models/UserRoleModel.js')).default
        const bcrypt = (await import('bcryptjs')).default
        
        // Delete existing admin if exists
        await User.deleteOne({ email: 'admin@test.com' })
        
        // Get Admin role
        const adminRole = await UserRoleModel.findOne({ name: 'Admin' })
        if (!adminRole) {
            return res.status(400).json({ message: 'Admin role not found' })
        }
        
        // Create admin user (password will be hashed by pre-save hook)
        const adminUser = await User.create({
            name: 'Admin User',
            email: 'admin@test.com',
            password: 'admin123',
            role: adminRole._id,
            phone: '1234567890',
            department: 'Administration',
            isActive: true,
            createdBy: 'System'
        })
        
        res.json({ 
            message: 'Admin user created successfully',
            user: {
                id: adminUser._id,
                name: adminUser.name,
                email: adminUser.email
            }
        })
    } catch (error) {
        console.error('Create admin error:', error)
        res.status(500).json({ message: 'Failed to create admin user', error: error.message })
    }
})

const DB_URL = process.env.MONGODB_URI || process.env.DB_URL || 'mongodb://localhost:27017/solar_business'
const PORT = process.env.PORT || 5000

// Start server first, then try to connect to MongoDB
app.listen(PORT, () => {
    console.log(`Server running on port: ${PORT}`)
    console.log('✅ Solar Business Management System API is ready!')
    console.log('📊 Available endpoints:')
    console.log('  - Dashboard: /api/dashboard')
    console.log('  - Customers: /api/customers')
    console.log('  - Products: /api/products')
    console.log('  - Orders: /api/orders')
    console.log('  - Quotations: /api/quotations')
    console.log('  - Payments: /api/payments')
    console.log('  - Installations: /api/installations')
    console.log('  - Services: /api/services')
    console.log('  - Site Surveys: /api/site-surveys')
    console.log('  - Expenses: /api/expenses')
    console.log('  - Reports: /api/reports')
    console.log('  - Settings: /api/settings')
    console.log('  - User Management: /api/user-management')
    console.log('  - Dealers: /api/dealers')
    console.log('  - WhatsApp: /api/whatsapp')
})

// Try to connect to MongoDB (optional for basic server functionality)
mongoose.connect(DB_URL, { useNewUrlParser: true, useUnifiedTopology: true})
    .then(async () => {
        console.log('✅ MongoDB connected successfully!')
        // Initialize default roles
        await initializeDefaultRoles()
    })
    .catch((error) => {
        console.log('⚠️  MongoDB connection failed:', error.message)
        console.log('Server is running without database connection')
    })

mongoose.set('useFindAndModify', false)
mongoose.set('useCreateIndex', true)

