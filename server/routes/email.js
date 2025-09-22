import express from 'express'
import nodemailer from 'nodemailer'
import puppeteer from 'puppeteer'
import { emailTemplate } from '../documents/email.js'

const router = express.Router()

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'shradha22899@gmail.com',
        pass: 'fuzd suym lzcg qrdl' 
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

// Convert number to words function
function convertNumberToWords(num) {
    if (num === 0) return 'Zero';
    
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const thousands = ['', 'Thousand', 'Lakh', 'Crore'];
    
    function convertHundreds(n) {
        let result = '';
        if (n >= 100) {
            result += ones[Math.floor(n / 100)] + ' Hundred ';
            n %= 100;
        }
        if (n >= 20) {
            result += tens[Math.floor(n / 10)] + ' ';
            n %= 10;
        } else if (n >= 10) {
            result += teens[n - 10] + ' ';
            return result;
        }
        if (n > 0) {
            result += ones[n] + ' ';
        }
        return result;
    }
    
    if (num < 0) return 'Negative ' + convertNumberToWords(-num);
    
    // Handle decimal part
    const parts = num.toString().split('.');
    const integerPart = parseInt(parts[0]);
    const decimalPart = parts[1] ? parseInt(parts[1].padEnd(2, '0').substring(0, 2)) : 0;
    
    let result = '';
    
    if (integerPart === 0) {
        result = 'Zero';
    } else {
        const crores = Math.floor(integerPart / 10000000);
        const lakhs = Math.floor((integerPart % 10000000) / 100000);
        const thousands = Math.floor((integerPart % 100000) / 1000);
        const hundreds = integerPart % 1000;
        
        if (crores > 0) {
            result += convertHundreds(crores) + 'Crore ';
        }
        if (lakhs > 0) {
            result += convertHundreds(lakhs) + 'Lakh ';
        }
        if (thousands > 0) {
            result += convertHundreds(thousands) + 'Thousand ';
        }
        if (hundreds > 0) {
            result += convertHundreds(hundreds);
        }
    }
    
    result += 'Rupees';
    
    if (decimalPart > 0) {
        result += ' and ' + convertHundreds(decimalPart) + 'Paise';
    }
    
    return result.trim();
}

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
                font-size: 11px; 
                line-height: 1.3; 
                background: white;
                color: black;
                margin: 0;
                padding: 0;
                width: 100%;
                min-height: 100vh;
            }
            .invoice-container { 
                width: 100%; 
                height: auto;
                margin: 0; 
                padding: 15mm;
                box-sizing: border-box;
            }

            /* Header Section */
            .header { 
                border: 1px solid #000; 
                margin-bottom: 0; 
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 12px 15px;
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
                font-size: 10px; 
                margin-bottom: 2px; 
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
                padding: 8px 12px; 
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
                padding: 10px 12px; 
                min-height: 90px;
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
                padding: 6px 4px; 
                font-size: 10px; 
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

            /* Left Column - Pay To, Amount in Words, Terms */
            .left-column { 
                flex: 0 0 60%; 
                display: flex;
                flex-direction: column;
                border-right: 1px solid #000; 
            }

            /* Pay To Section */
            .pay-to { 
                padding: 10px 12px; 
                border-bottom: 1px solid #000;
                font-size: 10px; 
            }
            .pay-to h3 {
                font-size: 10px;
                margin-bottom: 4px;
                text-decoration: underline;
            }
            .pay-to div {
                margin-bottom: 2px;
            }

            /* Amount in Words Section */
            .amount-words { 
                padding: 8px 10px; 
                font-size: 10px; 
                border-bottom: 1px solid #000;
            }

            /* Terms Section */
            .terms-section { 
                padding: 8px 10px; 
                font-size: 10px; 
                flex: 1;
            }

            /* Right Column - Amount Summary and Signature */
            .right-column { 
                flex: 1; 
                display: flex;
                flex-direction: column;
            }

            /* Amount Summary */
            .amount-summary { 
                border-bottom: 1px solid #000;
                font-size: 10px; 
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

            /* Signature Section */
            .signature-section { 
                padding: 8px 10px; 
                font-size: 10px; 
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
            
            <!-- Bottom Section with Bank Details and GST Summary -->
            <div style="display: flex; justify-content: space-between; border: 1px solid #000; border-top: none; padding: 10px;">
                <!-- Bank Details - Left Side -->
                <div style="width: 55%; font-size: 10px;">
                    <div style="font-weight: bold; margin-bottom: 8px;">Pay To:</div>
                    <div><strong>Bank Name:</strong> ${invoiceData.bankDetails?.bankName || "hdfc ltd"}</div>
                    <div><strong>Bank Account No:</strong> ${invoiceData.bankDetails?.accountNo || "1234567"}</div>
                    <div><strong>Bank IFSC:</strong> ${invoiceData.bankDetails?.ifsc || "hdfc0059"}</div>
                    <div><strong>Account Holder:</strong> ${invoiceData.bankDetails?.holderName || "shradha"}</div>
                </div>

                <!-- GST Breakdown Table - Right Side -->
                <div style="width: 40%;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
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
                    
                    <div style="margin-top: 10px; font-size: 9px;">
                        <div style="font-weight: bold; margin-bottom: 4px;">For ADROIT SOLAR ENERGY PVT. LTD.</div>
                        <div style="border: 1px dashed #999; height: 50px; display: flex; align-items: center; justify-content: center; margin-bottom: 4px; font-size: 8px; color: #666;">
                            Company Seal / Stamp
                        </div>
                        <div style="text-align: center; font-size: 8px;">Authorised Signatory</div>
                    </div>
                </div>
            </div>
            
            <!-- Amount in Words and Terms Section -->
            <div style="border: 1px solid #000; border-top: none; padding: 10px; font-size: 10px;">
                <div style="margin-bottom: 15px;">
                    <strong>Invoice Amount In Words:</strong><br>
                    ${convertNumberToWords(grandTotal)} Only
                </div>
                
                <div>
                    <strong>Terms & Conditions:</strong><br>
                    ${invoiceData.terms || "All disputes are subjected to Bareilly jurisdiction only."}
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
                top: '8mm',
                right: '8mm',
                bottom: '8mm',
                left: '8mm'
            },
            preferCSSPageSize: true
        });
        
        await browser.close();
        return pdfBuffer;
        
    } catch (error) {
        console.error('PDF generation error:', error);
        throw error;
    }
}

router.post('/send-quotation', async (req, res) => {
    try {
        const { 
            to,
            subject,
            message,
            quotationData,
            equipmentTotal,
            servicesTotal,
            subtotal,
            cgst,
            sgst,
            totalGst,
            grandTotal
        } = req.body;

        // Generate PDF first
        console.log('🔄 Generating PDF for quotation:', quotationData.quotationNo);
        const pdfBuffer = await generateQuotationPDF({
            quotationData,
            equipmentTotal,
            servicesTotal,
            subtotal,
            cgst,
            sgst,
            totalGst,
            grandTotal
        });
        console.log('✅ PDF generated successfully, size:', pdfBuffer.length, 'bytes');

        // Create simple HTML email content with PDF attachment
        const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px;">
                <h2 style="margin: 0;">Solar Installation Quotation</h2>
            </div>
            
            <div style="padding: 20px; background: #f9f9f9; margin: 20px 0; border-radius: 8px;">
                <p style="font-size: 16px; line-height: 1.6; margin: 0;">Dear ${quotationData.customer?.name || 'Valued Customer'},</p>
                <br>
                <p style="font-size: 16px; line-height: 1.6; margin: 0;">Please find attached your solar installation quotation.</p>
                <br>
                <p style="font-size: 16px; line-height: 1.6; margin: 0;">Best regards,<br><strong>${quotationData.company?.name || 'SolarTech Solutions Pvt Ltd'}</strong></p>
            </div>
        </div>`;

        // Email options with PDF attachment
        const filename = `Solar_Quotation_${quotationData.quotationNo || 'SQ-' + Date.now()}.pdf`;
        const mailOptions = {
            from: `"${quotationData.company?.name || 'SolarTech Solutions'}" <shradha22899@gmail.com>`,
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
        
        // Save to quotation history
        try {
            const historyData = {
                quotationNo: quotationData.quotationNo,
                customerName: quotationData.customer?.name,
                customerEmail: to,
                customerPhone: quotationData.customer?.phone,
                customerAddress: quotationData.customer?.address,
                date: new Date(),
                amount: grandTotal,
                systemCapacity: quotationData.system?.capacity,
                quotationData,
                equipmentTotal,
                servicesTotal,
                subtotal,
                cgst,
                sgst,
                totalGst,
                grandTotal,
                sentVia: 'email'
            };

            await fetch('http://localhost:5000/api/quotation-history/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(historyData)
            });
        } catch (historyError) {
            console.error('Failed to save to history:', historyError);
        }
        
        res.status(200).json({
            success: true,
            message: 'Quotation sent successfully via email with PDF attachment',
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

// Original quotation route (keeping for backward compatibility)
router.post('/send-quotation-old', async (req, res) => {
    try {
        const { 
            customerName, 
            customerEmail, 
            customerPhone, 
            customerAddress, 
            selectedProducts, 
            totalAmount, 
            discount 
        } = req.body;

        const finalAmount = totalAmount * (1 - discount/100);

        // Create HTML email content
        const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px;">
                <h1>Solar Installation Quotation</h1>
                <p>Professional Solar Solutions</p>
            </div>
            
            <div style="padding: 20px;">
                <h2 style="color: #333;">Dear ${customerName},</h2>
                <p>Thank you for your interest in our solar installation services. Please find your detailed quotation below:</p>
                
                <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #667eea; margin-top: 0;">Customer Information</h3>
                    <p><strong>Name:</strong> ${customerName}</p>
                    <p><strong>Email:</strong> ${customerEmail}</p>
                    <p><strong>Phone:</strong> ${customerPhone}</p>
                    <p><strong>Address:</strong> ${customerAddress}</p>
                </div>
                
                <div style="background: #fff; border: 1px solid #ddd; border-radius: 8px; margin: 20px 0;">
                    <h3 style="background: #667eea; color: white; padding: 15px; margin: 0; border-radius: 8px 8px 0 0;">Products & Services</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <thead>
                            <tr style="background: #f8f9fa;">
                                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Product</th>
                                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Brand & Model</th>
                                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #ddd;">Capacity</th>
                                <th style="padding: 10px; text-align: right; border-bottom: 1px solid #ddd;">Rate (₹)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${selectedProducts.map((product, index) => `
                                <tr>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${product.productName}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${product.brand} ${product.model}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee;">${product.capacity}</td>
                                    <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right; font-weight: bold; color: #28a745;">₹${product.sellingRate.toLocaleString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                
                <div style="background: #e9ecef; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #333; margin-top: 0;">Summary</h3>
                    <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                        <span>Subtotal:</span>
                        <span style="font-weight: bold;">₹${totalAmount.toLocaleString()}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin: 10px 0;">
                        <span>Discount (${discount}%):</span>
                        <span style="font-weight: bold; color: #dc3545;">-₹${(totalAmount * discount/100).toLocaleString()}</span>
                    </div>
                    <hr style="margin: 15px 0;">
                    <div style="display: flex; justify-content: space-between; margin: 10px 0; font-size: 18px;">
                        <span style="font-weight: bold;">Final Amount:</span>
                        <span style="font-weight: bold; color: #28a745;">₹${finalAmount.toLocaleString()}</span>
                    </div>
                </div>
                
                <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
                    <h4 style="color: #856404; margin-top: 0;">Terms & Conditions</h4>
                    <ul style="color: #856404; margin: 0; padding-left: 20px;">
                        <li>Prices are valid for 30 days from quotation date</li>
                        <li>Installation charges included in the quoted price</li>
                        <li>1 Year comprehensive warranty on all products</li>
                        <li>Payment terms: 50% advance, 50% on completion</li>
                        <li>GST will be charged as applicable</li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <p style="margin: 0; color: #666;">For any queries or to proceed with the installation:</p>
                    <p style="margin: 5px 0; font-weight: bold; color: #667eea;">Contact: +91 98765 43210</p>
                    <p style="margin: 5px 0; font-weight: bold; color: #667eea;">Email: shradha22899@gmail.com</p>
                </div>
                
                <div style="text-align: center; padding: 20px; background: #f8f9fa; border-radius: 8px;">
                    <p style="margin: 0; font-weight: bold; color: #333;">Best regards,</p>
                    <p style="margin: 5px 0; font-weight: bold; color: #667eea; font-size: 18px;">Solar Installation Team</p>
                    <p style="margin: 0; color: #666; font-size: 12px;">This is an automated quotation. Please save this email for your records.</p>
                </div>
            </div>
        </div>
        `;

        // Email options
        const mailOptions = {
            from: '"Solar Installation Team" <shradha22899@gmail.com>',
            to: customerEmail,
            subject: `Solar Installation Quotation - ${customerName} - QT${Date.now().toString().slice(-6)}`,
            html: htmlContent,
            attachments: []
        };

        // Send email
        const info = await transporter.sendMail(mailOptions);
        
        res.status(200).json({
            success: true,
            message: 'Quotation sent successfully',
            messageId: info.messageId,
            to: customerEmail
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

// PDF Generation Function
async function generateQuotationPDF(data) {
    const { 
        quotationData,
        equipmentTotal,
        servicesTotal,
        subtotal,
        cgst,
        sgst,
        totalGst,
        grandTotal
    } = data;

    // Create HTML content for PDF matching the reference design
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Solar Quotation - ${quotationData.quotationNo}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
                font-family: Arial, sans-serif; 
                font-size: 10px; 
                line-height: 1.2; 
                background: white;
                color: black;
                margin: 0;
                padding: 0;
            }
            .quotation-container { 
                width: 100%; 
                margin: 0; 
                padding: 15px;
                box-sizing: border-box;
                border: 2px solid #000;
            }

            /* Purple Header Section */
            .header { 
                background: linear-gradient(135deg, #6B46C1, #8B5CF6);
                color: white;
                text-align: center;
                padding: 12px;
                margin-bottom: 0;
            }
            .header h1 { 
                font-size: 16px; 
                font-weight: bold; 
                margin-bottom: 4px;
                letter-spacing: 1px;
            }
            .header .subtitle { 
                font-size: 10px; 
                opacity: 0.9;
            }

            /* Quotation Details Section */
            .quotation-details { 
                background: #f8f9fa;
                padding: 10px;
                border: 1px solid #000;
                display: grid;
                grid-template-columns: 1fr 1fr 1fr 1fr;
                gap: 12px;
                font-size: 9px;
            }
            .detail-item { 
                text-align: left;
            }
            .detail-item strong {
                display: block;
                margin-bottom: 2px;
                color: #333;
            }

            /* FROM and TO Section */
            .parties-section { 
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
                padding: 12px;
                border: 1px solid #000;
                border-top: none;
                font-size: 9px;
            }
            .party-section h3 {
                font-size: 10px;
                font-weight: bold;
                margin-bottom: 6px;
                color: #333;
            }
            .party-section div {
                margin-bottom: 2px;
                line-height: 1.2;
            }

            /* Equipment & Materials Section */
            .section-header {
                background: #f1f5f9;
                padding: 6px 10px;
                border: 1px solid #000;
                border-top: none;
                font-weight: bold;
                font-size: 10px;
                color: #334155;
            }

            /* Items Table */
            .items-table { 
                width: 100%; 
                border-collapse: collapse; 
                font-size: 9px;
                border: 1px solid #000;
                border-top: none;
            }
            .items-table th { 
                background: #f8f9fa; 
                padding: 6px 4px; 
                font-weight: bold; 
                text-align: center;
                font-size: 8px;
                border: 1px solid #000;
            }
            .items-table td { 
                padding: 5px 4px; 
                text-align: center;
                border: 1px solid #000;
            }
            .items-table td:nth-child(2) {
                text-align: left;
                font-weight: 500;
            }
            .items-table td:nth-child(5),
            .items-table td:nth-child(6) {
                text-align: right;
            }

            /* Installation & Services Section */
            .services-section {
                border: 1px solid #000;
                border-top: none;
            }
            .services-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 9px;
            }
            .services-table td {
                padding: 5px 10px;
                border: 1px solid #000;
            }
            .services-table td:first-child {
                font-weight: 500;
                width: 70%;
            }
            .services-table td:last-child {
                text-align: right;
                font-weight: bold;
            }

            /* Pricing Summary Section */
            .pricing-summary {
                background: #1e40af;
                color: white;
                padding: 6px 10px;
                border: 1px solid #000;
                border-top: none;
                font-weight: bold;
                font-size: 10px;
            }

            .summary-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 9px;
                border: 1px solid #000;
                border-top: none;
            }
            .summary-table td {
                padding: 5px 10px;
                border: 1px solid #000;
            }
            .summary-table td:first-child {
                font-weight: 500;
                width: 70%;
            }
            .summary-table td:last-child {
                text-align: right;
                font-weight: bold;
            }
            .grand-total {
                background: #1e40af !important;
                color: white !important;
                font-weight: bold !important;
                font-size: 10px !important;
            }

            /* Bottom Section */
            .bottom-section { 
                display: grid;
                grid-template-columns: 1fr 180px;
                gap: 15px;
                padding: 12px;
                border: 1px solid #000;
                border-top: none;
                font-size: 9px;
            }

            /* Terms Section */
            .terms-section h4 {
                font-size: 10px;
                margin-bottom: 6px;
                color: #333;
            }
            .terms-list {
                background: #fffbeb;
                padding: 8px;
                border-radius: 4px;
                border: 1px solid #fbbf24;
            }
            .terms-list div {
                margin-bottom: 2px;
                line-height: 1.2;
            }

            /* Signature Section */
            .signature-section { 
                text-align: center;
            }
            .signature-section h4 {
                font-size: 9px;
                margin-bottom: 6px;
                color: #333;
            }
            .signature-box { 
                height: 50px; 
                border: 1px solid #000;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 8px;
                color: #666;
                margin-bottom: 6px;
                background: #f9fafb;
            }
            .signature-text {
                font-size: 8px;
                color: #666;
            }
        </style>
    </head>
    <body>
        <div class="quotation-container">
            <!-- Purple Header -->
            <div class="header">
                <h1>SOLAR QUOTATION</h1>
                <div class="subtitle">Clean Energy Solutions for Your Home</div>
            </div>
            
            <!-- Quotation Details -->
            <div class="quotation-details">
                <div class="detail-item">
                    <strong>Quotation No:</strong>
                    ${quotationData.quotationNo || 'SQ-2025-001'}
                </div>
                <div class="detail-item">
                    <strong>Date:</strong>
                    ${quotationData.date ? new Date(quotationData.date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB')}
                </div>
                <div class="detail-item">
                    <strong>Valid Till:</strong>
                    ${quotationData.validTill ? new Date(quotationData.validTill).toLocaleDateString('en-GB') : new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString('en-GB')}
                </div>
                <div class="detail-item">
                    <strong>System Capacity:</strong>
                    ${quotationData.system?.capacity || '5'} KW
                </div>
            </div>
            
            <!-- FROM and TO Section -->
            <div class="parties-section">
                <div class="party-section">
                    <h3>FROM:</h3>
                    <div><strong>${quotationData.company?.name || quotationData.company?.businessName || 'Solar Tech Solutions Pvt Ltd'}</strong></div>
                    <div>${quotationData.company?.address || 'Plot No. 45, Industrial Area, Phase-II, Chandigarh - 160002'}</div>
                    <div>Phone: ${quotationData.company?.phone || '+91 172-2668778'}</div>
                    <div>Email: ${quotationData.company?.email || 'solartech2024@gmail.com'}</div>
                    <div>GST: ${quotationData.company?.gstNumber || '03AABCS1234F1Z5'}</div>
                </div>
                <div class="party-section">
                    <h3>TO:</h3>
                    <div><strong>${quotationData.customer?.name || 'Customer Name'}</strong></div>
                    <div>${quotationData.customer?.address || 'Customer Address'}</div>
                    <div>Phone: ${quotationData.customer?.phone || 'Customer Phone'}</div>
                    <div>Email: ${quotationData.customer?.email || 'Customer Email'}</div>
                </div>
            </div>

            <!-- Equipment & Materials Section -->
            <div class="section-header">Equipment & Materials</div>
            <table class="items-table">
                <thead>
                    <tr>
                        <th style="width: 5%;">Sr.</th>
                        <th style="width: 40%;">Item Description</th>
                        <th style="width: 10%;">Brand</th>
                        <th style="width: 8%;">Qty</th>
                        <th style="width: 12%;">Rate (₹)</th>
                        <th style="width: 12%;">Amount (₹)</th>
                    </tr>
                </thead>
                <tbody>
                    ${quotationData.equipment && quotationData.equipment.length > 0 ? quotationData.equipment.map((item, index) => `
                        <tr>
                            <td>${index + 1}</td>
                            <td>${item.item || item.name || item.description || 'N/A'}</td>
                            <td>${item.brand || 'N/A'}</td>
                            <td>${item.quantity || 0}</td>
                            <td>₹${(item.rate || item.price || 0).toLocaleString()}</td>
                            <td>₹${(item.amount || (item.quantity * (item.rate || item.price)) || 0).toLocaleString()}</td>
                        </tr>
                    `).join('') : `
                        <tr>
                            <td colspan="6" style="text-align: center; padding: 20px;">No equipment items added</td>
                        </tr>
                    `}
                    ${quotationData.equipment && quotationData.equipment.length > 0 ? `
                    <tr style="background: #f8f9fa;">
                        <td colspan="5"><strong>Equipment Subtotal</strong></td>
                        <td><strong>₹${equipmentTotal?.toLocaleString() || '0'}</strong></td>
                    </tr>
                    ` : ''}
                </tbody>
            </table>

            <!-- Installation & Services Section -->
            <div class="section-header">Installation & Services</div>
            <div class="services-section">
                <table class="services-table">
                    <tr>
                        <td><strong>Service Description</strong></td>
                        <td><strong>Amount (₹)</strong></td>
                    </tr>
                    ${quotationData.services && quotationData.services.length > 0 ? quotationData.services.map(service => `
                        <tr>
                            <td>${service.service || service.name || service.description || 'N/A'}</td>
                            <td>₹${(service.amount || service.price || 0).toLocaleString()}</td>
                        </tr>
                    `).join('') : `
                        <tr>
                            <td colspan="2" style="text-align: center; padding: 20px;">No services added</td>
                        </tr>
                    `}
                    ${quotationData.services && quotationData.services.length > 0 ? `
                    <tr style="background: #f8f9fa;">
                        <td><strong>Services Subtotal</strong></td>
                        <td><strong>₹${servicesTotal?.toLocaleString() || '0'}</strong></td>
                    </tr>
                    ` : ''}
                </table>
            </div>

            <!-- Pricing Summary -->
            <div class="pricing-summary">Pricing Summary</div>
            <table class="summary-table">
                <tr>
                    <td>Equipment</td>
                    <td>₹${equipmentTotal?.toLocaleString() || '0'}</td>
                </tr>
                <tr>
                    <td>Services</td>
                    <td>₹${servicesTotal?.toLocaleString() || '0'}</td>
                </tr>
                <tr>
                    <td>CGST (9%)</td>
                    <td>₹${cgst?.toLocaleString() || '0'}</td>
                </tr>
                <tr>
                    <td>SGST (9%)</td>
                    <td>₹${sgst?.toLocaleString() || '0'}</td>
                </tr>
                <tr>
                    <td>Total GST</td>
                    <td>₹${totalGst?.toLocaleString() || '0'}</td>
                </tr>
                <tr class="grand-total">
                    <td>GRAND TOTAL</td>
                    <td>₹${grandTotal?.toLocaleString() || '0'}</td>
                </tr>
            </table>

            <!-- Bottom Section -->
            <div class="bottom-section">
                <!-- Terms & Conditions -->
                <div class="terms-section">
                    <h4>Terms & Conditions</h4>
                    <div class="terms-list">
                        <div>• Installation timeline: 7-10 days</div>
                        <div>• Payment terms: 30% advance, 40% on material delivery, 30% on completion</div>
                        <div>• Warranty: 25 years on panels, 5 years on inverter</div>
                        <div>• Government subsidy assistance included</div>
                        <div>• All disputes subject to local jurisdiction</div>
                    </div>
                </div>
                
                <!-- Signature Section -->
                <div class="signature-section">
                    <h4>For Solar Tech Solutions Pvt Ltd</h4>
                    <div class="signature-box">
                        Company Seal / Stamp
                    </div>
                    <div class="signature-text">Authorised Signatory</div>
                </div>
            </div>
        </div>
    </body>
    </html>`;

    // Generate PDF using Puppeteer
    let browser;
    try {
        browser = await puppeteer.launch({ 
            headless: 'new',
            args: [
                '--no-sandbox', 
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--disable-web-security',
                '--disable-features=VizDisplayCompositor'
            ]
        });
        
        const page = await browser.newPage();
        
        // Set viewport for consistent rendering
        await page.setViewport({ width: 1200, height: 1600 });
        
        // Set content with proper wait conditions
        await page.setContent(htmlContent, { 
            waitUntil: 'networkidle2',
            timeout: 30000
        });
        
        // Generate PDF with proper settings
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: {
                top: '0mm',
                right: '0mm', 
                bottom: '0mm',
                left: '0mm'
            }
        });
        
        // Validate PDF buffer
        if (!pdfBuffer || pdfBuffer.length === 0) {
            throw new Error('PDF generation failed - empty buffer');
        }
        
        console.log('✅ PDF generated successfully, size:', pdfBuffer.length, 'bytes');
        return pdfBuffer;
        
    } catch (error) {
        console.error('❌ PDF generation error:', error);
        throw error;
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}
export default router;
