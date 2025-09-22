import express from 'express'
import nodemailer from 'nodemailer'
import puppeteer from 'puppeteer'
import { emailTemplate } from '../documents/email.js'

const router = express.Router()

// Email configuration
const transporter = nodemailer.createTransporter({
    service: 'gmail',
    auth: {
        user: 'shradha22899@gmail.com',
        pass: 'fuzd suym lzcg qrdl' // Gmail App Password
    }
})

// Test transporter connection
transporter.verify((error, success) => {
    if (error) {
        console.log('❌ Email transporter error:', error);
    } else {
        console.log('✅ Email server is ready to send messages');
    }
});

// Send invoice email with PDF attachment
router.post('/send-invoice', async (req, res) => {
    try {
        const { 
            to,
            subject,
            message,
            invoiceData,
            subtotal,
            cgst,
            sgst,
            igst,
            grandTotal
        } = req.body;

        // Validate required data
        if (!invoiceData) {
            return res.status(400).json({
                success: false,
                message: 'Invoice data is required'
            });
        }

        // Generate PDF first
        console.log('🔄 Generating PDF for invoice:', invoiceData.invoiceNumber);
        const pdfBuffer = await generateInvoicePDF({
            invoiceData,
            subtotal,
            cgst,
            sgst,
            igst,
            grandTotal
        });
        console.log('✅ PDF generated successfully, size:', pdfBuffer.length, 'bytes');

        // Create comprehensive HTML email content
        const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Tax Invoice from ${invoiceData.company?.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Arial', sans-serif; background: white; margin: 0; padding: 0; }
            .email-container { max-width: 600px; margin: 0 auto; background: white; border: 1px solid #ddd; }
            
            /* Blue Header matching invoice */
            .email-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
            .email-header h1 { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .company-name { font-size: 14px; font-weight: normal; opacity: 0.9; }
            
            /* Content Section */
            .email-content { padding: 20px; }
            .greeting { font-size: 16px; color: #333; margin-bottom: 15px; }
            .message { font-size: 14px; color: #555; line-height: 1.5; margin-bottom: 20px; }
            
            /* Invoice Details Card */
            .invoice-card { background: #f8f9fa; border-radius: 6px; padding: 15px; margin: 15px 0; border-left: 3px solid #667eea; }
            .card-title { font-size: 16px; font-weight: bold; color: #333; margin-bottom: 12px; }
            
            .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px; }
            .detail-item { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #e9ecef; font-size: 12px; }
            .detail-label { font-weight: bold; color: #333; }
            .detail-value { color: #666; }
            
            /* Amount Highlight */
            .amount-highlight { background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 15px; border-radius: 6px; text-align: center; margin: 15px 0; }
            .amount-label { font-size: 12px; opacity: 0.9; margin-bottom: 3px; }
            .amount-value { font-size: 20px; font-weight: bold; }
            
            /* Attachment Notice */
            .attachment-notice { background: #e7f3ff; border: 1px solid #b3d9ff; border-radius: 6px; padding: 12px; margin: 15px 0; text-align: center; font-size: 12px; }
            .attachment-text { font-weight: bold; color: #0066cc; }
            
            /* Footer */
            .email-footer { background: #f8f9fa; padding: 15px; text-align: center; border-top: 1px solid #e9ecef; }
            .footer-text { color: #666; font-size: 12px; line-height: 1.4; }
            .company-info { margin-top: 10px; font-size: 10px; color: #999; }
        </style>
    </head>
    <body>
        <div class="email-container">
            <!-- Header matching invoice design -->
            <div class="email-header">
                <h1>TAX INVOICE</h1>
                <div class="company-name">${invoiceData.company?.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
            </div>
            
            <div class="email-content">
                <div class="greeting">Dear ${invoiceData.buyer?.name || 'Valued Customer'},</div>
                
                <div class="message">
                    ${message || 'Please find attached your tax invoice for recent purchase. We appreciate your business and trust in our solar energy solutions.'}
                </div>
                
                <!-- Invoice Summary Card -->
                <div class="invoice-card">
                    <div class="card-title">Invoice Summary</div>
                    <div class="invoice-details">
                        <div class="detail-item">
                            <span class="detail-label">Invoice Number:</span>
                            <span class="detail-value">${invoiceData.invoiceNumber || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Invoice Date:</span>
                            <span class="detail-value">${new Date(invoiceData.date).toLocaleDateString('en-IN')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Customer Name:</span>
                            <span class="detail-value">${invoiceData.buyer?.name || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">GST Number:</span>
                            <span class="detail-value">${invoiceData.company?.gstin || '27AABCA1234M1Z5'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Amount Highlight -->
                <div class="amount-highlight">
                    <div class="amount-label">Total Invoice Amount</div>
                    <div class="amount-value">₹${parseFloat(grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                </div>
                
                <!-- Attachment Notice -->
                <div class="attachment-notice">
                    <div class="attachment-text">📎 Complete PDF Invoice is attached to this email</div>
                </div>
                
                <div class="message">
                    The attached PDF contains detailed information including itemized charges, GST breakdown, 
                    bank details for payment, and terms & conditions. Please review the document carefully.
                </div>
            </div>
            
            <!-- Footer -->
            <div class="email-footer">
                <div class="footer-text">
                    <strong>Thank you for your business!</strong><br>
                    This is an automated email from our billing system.
                </div>
                <div class="company-info">
                    ${invoiceData.company?.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'} | 
                    ${invoiceData.company?.email || 'shradha22899@gmail.com'} | 
                    ${invoiceData.company?.phone || '+91-XXXXXXXXXX'}
                </div>
            </div>
        </div>
    </body>
    </html>`;

        // Email options with PDF attachment
        const filename = `Tax_Invoice_${invoiceData.invoiceNumber || 'INV-' + Date.now()}.pdf`;
        const mailOptions = {
            from: `"${invoiceData.company?.companyName || 'Adroit Solar'}" <shradha22899@gmail.com>`,
            to: to,
            subject: subject,
            html: htmlContent,
            attachments: [
                {
                    filename: filename,
                    content: pdfBuffer,
                    contentType: 'application/pdf'
                }
            ]
        };
        
        console.log('📧 Sending email with PDF attachment:', filename, 'Size:', pdfBuffer.length, 'bytes');

        // Send email
        const info = await transporter.sendMail(mailOptions);
        
        res.status(200).json({
            success: true,
            message: 'Invoice sent successfully via email with PDF attachment',
            messageId: info.messageId,
            to: to,
            attachmentSize: pdfBuffer.length
        });

    } catch (error) {
        console.error('Email sending error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send email',
            error: error.message
        });
    }
});

// Invoice PDF Generation Function - Matches exact template layout
async function generateInvoicePDF(data) {
    const { 
        invoiceData,
        subtotal,
        cgst,
        sgst,
        igst,
        grandTotal
    } = data;

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Tax Invoice - ${invoiceData.invoiceNumber}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
                font-family: Arial, sans-serif; 
                font-size: 10px; 
                line-height: 1.2; 
                background: white;
                color: black;
            }
            .invoice-container { 
                width: 100%; 
                max-width: 210mm; 
                margin: 0 auto; 
                padding: 5mm;
            }

            /* Header Section */
            .header { 
                border: 1px solid #000; 
                margin-bottom: 0; 
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 8px 12px;
            }
            .company-info { 
                flex: 1; 
            }
            .company-info h1 { 
                font-size: 14px; 
                font-weight: bold; 
                margin-bottom: 3px; 
            }
            .company-info div { 
                font-size: 9px; 
                margin-bottom: 1px; 
            }
            .tax-invoice { 
                font-size: 16px; 
                font-weight: bold; 
                text-align: center;
                border: 2px solid #000;
                padding: 8px 15px;
                margin-left: 20px;
            }

            /* Invoice Details Row */
            .invoice-details { 
                border: 1px solid #000; 
                border-top: none;
                display: flex; 
                font-size: 9px; 
            }
            .detail-item { 
                flex: 1; 
                padding: 6px 8px; 
                border-right: 1px solid #000; 
                text-align: center;
            }
            .detail-item:last-child { 
                border-right: none; 
            }
            .detail-item strong {
                display: block;
                margin-bottom: 2px;
            }

            /* Consignee and Buyer Section */
            .consignee-buyer { 
                border: 1px solid #000; 
                border-top: none;
                display: flex; 
            }
            .consignee, .buyer { 
                flex: 1; 
                padding: 6px 8px; 
                min-height: 80px;
            }
            .buyer {
                border-left: 1px solid #000;
            }
            .section-title { 
                font-weight: bold; 
                margin-bottom: 4px; 
                font-size: 9px;
                text-decoration: underline;
            }
            .consignee div, .buyer div {
                font-size: 9px;
                margin-bottom: 1px;
            }

            /* Items Table */
            .items-table { 
                width: 100%; 
                border-collapse: collapse; 
                border: 1px solid #000;
                border-top: none;
            }
            .items-table th, .items-table td { 
                border: 1px solid #000; 
                padding: 4px 2px; 
                font-size: 9px; 
                text-align: center;
            }
            .items-table th { 
                background: #f5f5f5; 
                font-weight: bold; 
            }
            .items-table td:nth-child(2) {
                text-align: left;
            }
            .items-table td:nth-child(5),
            .items-table td:nth-child(7),
            .items-table td:nth-child(8),
            .items-table td:nth-child(9) {
                text-align: right;
            }

            /* Bottom Section */
            .bottom-section { 
                display: flex; 
                border: 1px solid #000; 
                border-top: none; 
            }

            /* Pay To Section */
            .pay-to { 
                flex: 0 0 35%; 
                padding: 6px 8px; 
                border-right: 1px solid #000; 
                font-size: 9px; 
            }
            .pay-to h3 {
                font-size: 10px;
                margin-bottom: 4px;
                text-decoration: underline;
            }
            .pay-to div {
                margin-bottom: 2px;
            }

            /* Amount Summary */
            .amount-summary { 
                flex: 0 0 25%; 
                border-right: 1px solid #000; 
                font-size: 9px; 
            }
            .amount-row { 
                display: flex;
                justify-content: space-between;
                padding: 3px 6px; 
                border-bottom: 1px solid #000;
            }
            .amount-row:last-child {
                border-bottom: none;
            }

            /* Terms and Signature */
            .terms-signature { 
                flex: 1; 
                display: flex;
                flex-direction: column;
            }
            .amount-words { 
                padding: 6px 8px; 
                font-size: 9px; 
                border-bottom: 1px solid #000;
                flex: 1;
            }
            .terms-section { 
                padding: 6px 8px; 
                font-size: 9px; 
                border-bottom: 1px solid #000;
                flex: 1;
            }
            .signature-section { 
                padding: 6px 8px; 
                font-size: 9px; 
                text-align: center;
                flex: 1;
            }
            .signature-box { 
                height: 40px; 
                margin: 4px 0; 
                border: 1px dashed #666;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 8px;
                color: #666;
            }

            /* Footer */
            .footer { 
                text-align: center; 
                font-size: 8px; 
                margin-top: 6px; 
                color: #666; 
            }
        </style>
    </head>
    <body>
        <div class="invoice-container">
            <!-- Header -->
            <div class="header">
                <div class="company-info">
                    <h1>${invoiceData.company?.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</h1>
                    <div>${invoiceData.company?.address || '123 Solar Street, Green Energy Complex'}</div>
                    <div>${invoiceData.company?.city || 'Mumbai, Maharashtra - 400001'}</div>
                    <div>Email: ${invoiceData.company?.email || 'shradha22899@gmail.com'}</div>
                    <div>Phone: ${invoiceData.company?.phone || '+91 98765 43210'}</div>
                    <div>PAN: ${invoiceData.company?.pan || 'AABCA1234M'}</div>
                    <div>GSTIN/UIN: ${invoiceData.company?.gstin || '27AABCA1234M1Z5'}</div>
                    <div>State Name: ${invoiceData.company?.state || 'Maharashtra, Code: 27'}</div>
                    <div>Website: ${invoiceData.company?.website || 'www.adroitsolar.com'}</div>
                </div>
                <div class="tax-invoice">
                    TAX INVOICE
                </div>
            </div>
            
            <!-- Invoice Details -->
            <div class="invoice-details">
                <div class="detail-item">
                    <strong>Invoice No.</strong>
                    ${invoiceData.invoiceNumber || 'ADR-4'}
                </div>
                <div class="detail-item">
                    <strong>Date</strong>
                    ${invoiceData.date ? new Date(invoiceData.date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}
                </div>
            </div>
            
            <!-- Consignee and Buyer -->
            <div class="consignee-buyer">
                <div class="consignee">
                    <div class="section-title">Consignee (Same as Buyer)</div>
                    <div><strong>${invoiceData.buyer?.name || 'Customer Name'}</strong></div>
                    <div>${invoiceData.buyer?.address || 'Customer Address'}</div>
                    <div>${invoiceData.buyer?.city || ''}</div>
                    <div>Phone: ${invoiceData.buyer?.phone || 'N/A'}</div>
                    <div>Email: ${invoiceData.buyer?.email || 'N/A'}</div>
                </div>
                <div class="buyer">
                    <div class="section-title">Buyer</div>
                    <div><strong>${invoiceData.buyer?.name || 'Customer Name'}</strong></div>
                    <div>${invoiceData.buyer?.address || 'Customer Address'}</div>
                    <div>${invoiceData.buyer?.city || ''}</div>
                    <div>GSTIN/UIN: ${invoiceData.buyer?.gstin || 'N/A'}</div>
                    <div>State Name: ${invoiceData.buyer?.state || 'N/A'}</div>
                </div>
            </div>
            
            <!-- Items Table -->
            <table class="items-table">
                <thead>
                    <tr>
                        <th style="width: 5%;">Sl</th>
                        <th style="width: 35%;">Description of Goods</th>
                        <th style="width: 10%;">HSN/SAC</th>
                        <th style="width: 8%;">Qty</th>
                        <th style="width: 12%;">Rate</th>
                        <th style="width: 8%;">Per</th>
                        <th style="width: 12%;">Amount</th>
                        <th style="width: 10%;">GST</th>
                        <th style="width: 12%;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoiceData.items && invoiceData.items.length > 0 ? invoiceData.items.map((item, index) => `
                        <tr>
                            <td>${index + 1}</td>
                            <td style="text-align: left;">${item.description || item.name || 'Solar Panel System'}</td>
                            <td>${item.hsn || 'N/A'}</td>
                            <td>${item.quantity || 1}</td>
                            <td style="text-align: right;">₹${(item.rate || 0).toFixed(2)}</td>
                            <td>${item.unit || 'KW'}</td>
                            <td style="text-align: right;">₹${((item.quantity || 1) * (item.rate || 0)).toFixed(2)}</td>
                            <td style="text-align: right;">₹${(((item.quantity || 1) * (item.rate || 0)) * 0.18).toFixed(2)}</td>
                            <td style="text-align: right;">₹${(((item.quantity || 1) * (item.rate || 0)) * 1.18).toFixed(2)}</td>
                        </tr>
                    `).join('') : `
                        <tr>
                            <td>1</td>
                            <td style="text-align: left;">Solar Panel System</td>
                            <td>N/A</td>
                            <td>1</td>
                            <td style="text-align: right;">₹${(subtotal || 0).toFixed(2)}</td>
                            <td>KW</td>
                            <td style="text-align: right;">₹${(subtotal || 0).toFixed(2)}</td>
                            <td style="text-align: right;">₹${((cgst || 0) + (sgst || 0) + (igst || 0)).toFixed(2)}</td>
                            <td style="text-align: right;">₹${(grandTotal || 0).toFixed(2)}</td>
                        </tr>
                    `}
                </tbody>
            </table>
            
            <!-- Bottom Section -->
            <div class="bottom-section">
                <!-- Pay To -->
                <div class="pay-to">
                    <h3>Pay To:</h3>
                    <div><strong>Bank Name:</strong></div>
                    <div>${invoiceData.bankDetails?.bankName || '_________________'}</div>
                    <div><strong>Bank Account No:</strong></div>
                    <div>${invoiceData.bankDetails?.accountNumber || '_________________'}</div>
                    <div><strong>Bank IFSC:</strong></div>
                    <div>${invoiceData.bankDetails?.ifscCode || '_________________'}</div>
                    <div><strong>Account Holder:</strong></div>
                    <div>${invoiceData.bankDetails?.holderName || '_________________'}</div>
                </div>
                
                <!-- GST Breakdown Table -->
                <div style="width: 100%;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 15px;">
                        <tbody>
                            <tr>
                                <td style="border: 1px solid #000; padding: 6px; font-weight: bold;">Subtotal</td>
                                <td style="border: 1px solid #000; padding: 6px; text-align: right;">
                                    ${subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                </td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #000; padding: 6px;">CGST</td>
                                <td style="border: 1px solid #000; padding: 6px; text-align: right;">
                                    ${cgst?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                </td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #000; padding: 6px;">SGST</td>
                                <td style="border: 1px solid #000; padding: 6px; text-align: right;">
                                    ${sgst?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                </td>
                            </tr>
                            <tr>
                                <td style="border: 1px solid #000; padding: 6px;">IGST</td>
                                <td style="border: 1px solid #000; padding: 6px; text-align: right;">
                                    ${igst?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                </td>
                            </tr>
                            <tr style="background: #f2f2f2; font-weight: bold;">
                                <td style="border: 1px solid #000; padding: 6px;">Grand Total</td>
                                <td style="border: 1px solid #000; padding: 6px; text-align: right;">
                                    ${grandTotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '0.00'}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    
                    <div style="font-size: 9px; text-align: center;">
                        <div style="font-weight: bold; margin-bottom: 4px;">For ADROIT SOLAR ENERGY PVT. LTD.</div>
                        <div style="border: 1px dashed #999; height: 50px; display: flex; align-items: center; justify-content: center; margin-bottom: 4px; font-size: 8px; color: #666;">
                            Company Seal / Stamp
                        </div>
                        <div style="font-size: 8px;">Authorised Signatory</div>
                    </div>
                </div>
                
                <!-- Terms and Signature -->
                <div class="terms-signature">
                    <div class="amount-words">
                        <strong>Invoice Amount In Words:</strong><br>
                        ${invoiceData.amountInWords || 'Zero'}
                    </div>
                    <div class="terms-section">
                        <strong>Terms & Conditions:</strong><br>
                        ${invoiceData.terms || 'All disputes are subjected to Bareilly jurisdiction only.'}
                    </div>
                    <div class="signature-section">
                        <div class="signature-box">
                            Stamp Here
                        </div>
                        <strong>Company Seal / Stamp</strong>
                    </div>
                </div>
            </div>
            
            <div class="footer">
                This is a Computer Generated Invoice
            </div>
        </div>
    </body>
    </html>`;

    try {
        const browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        
        const page = await browser.newPage();
        await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
        
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: {
                top: '10mm',
                right: '10mm',
                bottom: '10mm',
                left: '10mm'
            }
        });
        
        await browser.close();
        return pdfBuffer;
        
    } catch (error) {
        console.error('PDF generation error:', error);
        throw error;
    }
}

export default router;
