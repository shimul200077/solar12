import nodemailer from 'nodemailer'
import { getCAReport } from './reports.js'

// Email CA Report
export const emailCAReport = async (req, res) => {
    try {
        const { email, dateFilter, startDate, endDate } = req.body
        
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email address is required' })
        }
        
        // Get CA report data - bypass auth by creating mock req with no auth headers
        const reportReq = { 
            query: { dateFilter, startDate, endDate },
            headers: {} // No auth headers
        }
        let reportData = null
        
        // Mock response object to capture data
        const mockRes = {
            status: () => ({
                json: (data) => {
                    reportData = data
                    return data
                }
            })
        }
        
        await getCAReport(reportReq, mockRes)
        
        if (!reportData || !reportData.success) {
            throw new Error('Failed to generate CA report data')
        }
        
        // Create email transporter
        const transporter = nodemailer.createTransporter({
            service: 'gmail',
            auth: {
                user: 'shradha22899@gmail.com',
                pass: 'fuzd suym lzcg qrdl' // Gmail App Password
            }
        })
        
        // Prepare CSV content for attachment
        const csvData = []
        csvData.push([
            'Invoice Number', 'Date', 'Customer Name', 'Customer Email', 'Customer Phone',
            'Customer Address', 'Customer GSTIN', 'Item Description', 'HSN Code', 'Quantity',
            'Rate', 'Unit', 'Item Total', 'Subtotal', 'CGST', 'SGST', 'IGST', 'Total Amount',
            'Status', 'Mode of Payment', 'Destination', 'E-way Bill No', 'Buyers Order No',
            'Notes', 'Created Date'
        ])
        
        reportData.data.invoices.forEach(invoice => {
            if (invoice.items && invoice.items.length > 0) {
                invoice.items.forEach(item => {
                    csvData.push([
                        invoice.invoiceNumber || '',
                        invoice.date ? new Date(invoice.date).toLocaleDateString() : '',
                        invoice.customerName || '',
                        invoice.customerEmail || '',
                        invoice.customerPhone || '',
                        invoice.customerAddress || '',
                        invoice.customerGSTIN || '',
                        item.description || '',
                        item.hsn || '',
                        item.quantity || 0,
                        item.rate || 0,
                        item.unit || '',
                        (item.quantity * item.rate) || 0,
                        invoice.subtotal || 0,
                        invoice.cgst || 0,
                        invoice.sgst || 0,
                        invoice.igst || 0,
                        invoice.total || 0,
                        invoice.status || '',
                        invoice.modeOfPayment || '',
                        invoice.destination || '',
                        invoice.ewayBillNo || '',
                        invoice.buyersOrderNo || '',
                        invoice.notes || '',
                        invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString() : ''
                    ])
                })
            } else {
                csvData.push([
                    invoice.invoiceNumber || '',
                    invoice.date ? new Date(invoice.date).toLocaleDateString() : '',
                    invoice.customerName || '',
                    invoice.customerEmail || '',
                    invoice.customerPhone || '',
                    invoice.customerAddress || '',
                    invoice.customerGSTIN || '',
                    'No items',
                    '',
                    0,
                    0,
                    '',
                    0,
                    invoice.subtotal || 0,
                    invoice.cgst || 0,
                    invoice.sgst || 0,
                    invoice.igst || 0,
                    invoice.total || 0,
                    invoice.status || '',
                    invoice.modeOfPayment || '',
                    invoice.destination || '',
                    invoice.ewayBillNo || '',
                    invoice.buyersOrderNo || '',
                    invoice.notes || '',
                    invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString() : ''
                ])
            }
        })
        
        const csvContent = csvData.map(row => 
            row.map(field => `"${field}"`).join(',')
        ).join('\n')
        
        // Email content
        const emailSubject = `CA Report - ${dateFilter.toUpperCase()} - ${new Date().toLocaleDateString()}`
        const emailBody = `
Dear CA,

Please find attached the comprehensive financial report for the requested period.

Report Summary:
- Total Revenue: ₹${reportData.data.summary.totalRevenue.toLocaleString()}
- Total Expenses: ₹${reportData.data.summary.totalExpenses.toLocaleString()}
- Net Profit: ₹${reportData.data.summary.netProfit.toLocaleString()}
- Total GST: ₹${reportData.data.summary.totalGST.toLocaleString()}
- Pending Payments: ₹${reportData.data.summary.pendingPayments.toLocaleString()}

The attached CSV file contains detailed invoice information including:
- Complete invoice details with customer information
- Item-wise breakdown with HSN codes
- GST calculations (CGST, SGST, IGST)
- Payment modes and shipping details
- All relevant business transaction data

Best regards,
Adroit Solar Energy Team
        `
        
        const mailOptions = {
            from: 'shradha22899@gmail.com',
            to: email,
            subject: emailSubject,
            text: emailBody,
            attachments: [
                {
                    filename: `CA_Report_Detailed_${new Date().toISOString().split('T')[0]}.csv`,
                    content: csvContent,
                    contentType: 'text/csv'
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
