import React, { useState, useEffect } from 'react'

const CAReports = () => {
    // Use environment-based API base for deployment compatibility
    const API = (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API) || ''
    const [dateFilter, setDateFilter] = useState('month')
    const [customDateRange, setCustomDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    })
    const [activeTab, setActiveTab] = useState(0)
    const [caEmail, setCaEmail] = useState('')
    const [caWhatsApp, setCaWhatsApp] = useState('')
    const [reportData, setReportData] = useState({
        summary: {
            totalRevenue: 0,
            totalExpenses: 0,
            netProfit: 0,
            totalGST: 0,
            totalTDS: 0,
            pendingPayments: 0
        },
        profitLoss: [],
        balanceSheet: [],
        gstData: [],
        tdsData: [],
        cashFlow: [],
        invoices: [],
        expenses: []
    })
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        fetchCAReportData()
    }, [dateFilter, customDateRange])

    const fetchCAReportData = async () => {
        try {
            setLoading(true)
            console.log('Fetching CA report data...')
            
            // Check for token in different locations
            let token = localStorage.getItem('token')
            if (!token) {
                const profile = localStorage.getItem('profile')
                if (profile) {
                    const profileData = JSON.parse(profile)
                    token = profileData.token
                }
            }
            
            console.log('Token from localStorage:', token ? 'Token exists' : 'No token found')
            
            // Temporary bypass for testing
            // if (!token) {
            //     alert('Please login first to access CA Reports')
            //     window.location.href = '/login'
            //     return
            // }
            
            let url = `${API}/api/reports/ca-reports`
            
            // Build query parameters
            const params = new URLSearchParams()
            params.append('dateFilter', dateFilter)
            
            if (dateFilter === 'custom') {
                params.append('startDate', customDateRange.startDate)
                params.append('endDate', customDateRange.endDate)
            }
            
            console.log('Making request to:', `${url}?${params}`)
            
            const response = await fetch(`${url}?${params}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            })
            
            console.log('Response status:', response.status)
            console.log('Response headers:', response.headers)
            
            const responseText = await response.text()
            console.log('Raw response:', responseText)
            
            let result
            try {
                result = JSON.parse(responseText)
            } catch (parseError) {
                console.error('JSON parse error:', parseError)
                throw new Error('Server returned invalid JSON: ' + responseText.substring(0, 100))
            }
            
            if (result.success) {
                setReportData(result.data)
            } else {
                throw new Error(result.message || 'Failed to fetch data')
            }
        } catch (error) {
            console.error('Error fetching CA report data:', error)
            alert('Error fetching CA report data: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const handleExport = async (format) => {
        try {
            setLoading(true)
            const token = localStorage.getItem('token')

            const params = new URLSearchParams()
            params.append('dateFilter', dateFilter)
            params.append('format', format)

            if (dateFilter === 'custom') {
                params.append('startDate', customDateRange.startDate)
                params.append('endDate', customDateRange.endDate)
            }

            const resp = await fetch(`${API}/api/reports/ca-reports/export?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            })

            const ct = resp.headers.get('Content-Type') || ''

            if (!resp.ok) {
                // Try to parse server error
                let msg = `Export failed (${resp.status})`
                try {
                    const errJson = await resp.json()
                    if (errJson?.message) msg = errJson.message
                } catch (_) { /* ignore */ }
                throw new Error(msg)
            }

            // If server returned JSON, it is an error/warning – don't save as file
            if (ct.includes('application/json')) {
                const data = await resp.json()
                throw new Error(data?.message || 'Server returned JSON instead of file')
            }

            // Basic content-type validation
            const expected = {
                pdf: 'application/pdf',
                xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                csv: 'text/csv'
            }[format]

            if (expected && !ct.includes(expected)) {
                // Fallback: still try to read text to show meaningful message
                const text = await resp.text()
                throw new Error(`Unexpected file type: ${ct || 'unknown'}. ${text?.slice(0, 120)}`)
            }

            const blob = await resp.blob()
            if (!blob || blob.size < 1000 && format === 'pdf') {
                throw new Error('Received empty/invalid PDF from server')
            }

            const url = window.URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url
            a.download = `ca-report-${new Date().toISOString().split('T')[0]}.${format}`
            document.body.appendChild(a)
            a.click()
            window.URL.revokeObjectURL(url)
            document.body.removeChild(a)
        } catch (error) {
            console.error('Export error:', error)
            alert('Export failed: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const handleEmailSend = async () => {
        if (!caEmail) {
            alert('Please enter CA email address')
            return
        }
        
        try {
            setLoading(true)
            const token = localStorage.getItem('token')
            
            const params = new URLSearchParams()
            params.append('dateFilter', dateFilter)
            params.append('email', caEmail)
            
            if (dateFilter === 'custom') {
                params.append('startDate', customDateRange.startDate)
                params.append('endDate', customDateRange.endDate)
            }
            
            const response = await fetch(`${API}/api/reports/ca-reports/email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: caEmail,
                    dateFilter,
                    startDate: customDateRange.startDate,
                    endDate: customDateRange.endDate
                })
            })
            
            const result = await response.json()
            
            if (result.success) {
                alert('CA Report sent successfully to ' + caEmail)
                setCaEmail('')
            } else {
                throw new Error(result.message || 'Failed to send email')
            }
        } catch (error) {
            console.error('Email send error:', error)
            alert('Failed to send email: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const downloadCSV = () => {
        try {
            // Prepare comprehensive CSV data with all invoice details
            const csvData = []
            
            // Add headers
            csvData.push([
                'Invoice Number',
                'Date',
                'Customer Name',
                'Customer Email',
                'Customer Phone',
                'Customer Address',
                'Customer GSTIN',
                'Item Description',
                'HSN Code',
                'Quantity',
                'Rate',
                'Unit',
                'Item Total',
                'Subtotal',
                'CGST',
                'SGST',
                'IGST',
                'Total Amount',
                'Status',
                'Mode of Payment',
                'Destination',
                'E-way Bill No',
                'Buyers Order No',
                'Notes',
                'Created Date'
            ])
            
            // Add invoice data rows
            reportData.invoices.forEach(invoice => {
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
            
            // Convert to CSV string
            const csvContent = csvData.map(row => 
                row.map(field => `"${field}"`).join(',')
            ).join('\n')
            
            // Download CSV
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
            const link = document.createElement('a')
            const url = URL.createObjectURL(blob)
            link.setAttribute('href', url)
            link.setAttribute('download', `CA_Report_Detailed_${new Date().toISOString().split('T')[0]}.csv`)
            link.style.visibility = 'hidden'
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            
        } catch (error) {
            console.error('CSV download error:', error)
            alert('Failed to download CSV: ' + error.message)
        }
    }

    const handleWhatsAppSend = async () => {
        if (!caWhatsApp) {
            alert('Please enter CA WhatsApp number')
            return
        }
        
        try {
            setLoading(true)
            const token = localStorage.getItem('token')
            
            const requestBody = {
                whatsapp: caWhatsApp,
                dateFilter,
                ...(dateFilter === 'custom' && {
                    startDate: customDateRange.startDate,
                    endDate: customDateRange.endDate
                })
            }
            
            const response = await fetch(`${API}/api/reports/ca-reports/whatsapp`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestBody)
            })
            
            const result = await response.json()
            
            if (result.success) {
                alert(`Report sent to WhatsApp ${caWhatsApp}`)
            } else {
                throw new Error(result.message || 'Failed to send WhatsApp')
            }
        } catch (error) {
            console.error('WhatsApp send error:', error)
            alert('Failed to send WhatsApp: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const tabContent = () => {
        switch(activeTab) {
            case 0: // P&L
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>Profit & Loss Statement</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Category</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Amount (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.profitLoss && reportData.profitLoss.length > 0 ? (
                                    reportData.profitLoss.map((item, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.category}</td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {item.amount.toLocaleString('en-IN')}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="2" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                                            No profit & loss data available for the selected period
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            case 1: // Balance Sheet
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>Balance Sheet</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Item</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Amount (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.balanceSheet && reportData.balanceSheet.length > 0 ? (
                                    reportData.balanceSheet.map((item, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.item}</td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {item.amount.toLocaleString('en-IN')}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="2" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                                            No balance sheet data available for the selected period
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            case 2: // GST Reports
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>GST Reports</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Month</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>CGST (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>SGST (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>IGST (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.gstData && reportData.gstData.length > 0 ? (
                                    reportData.gstData.map((item, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.month}</td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {item.cgst?.toLocaleString('en-IN') || '0'}
                                            </td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {item.sgst?.toLocaleString('en-IN') || '0'}
                                            </td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {item.igst?.toLocaleString('en-IN') || '0'}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                                            No GST data available for the selected period
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            case 3: // TDS Reports
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>TDS Reports</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Section</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Amount (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.tdsData.map((item, index) => (
                                    <tr key={index}>
                                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.section}</td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {item.amount.toLocaleString('en-IN')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            case 4: // Cash Flow
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>Cash Flow Statement</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Month</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Inflow (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Outflow (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Net (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.cashFlow.map((item, index) => (
                                    <tr key={index}>
                                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.month}</td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {item.inflow.toLocaleString('en-IN')}
                                        </td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {item.outflow.toLocaleString('en-IN')}
                                        </td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {(item.inflow - item.outflow).toLocaleString('en-IN')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            case 5: // Invoice Details
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>Invoice Details</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Invoice ID</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Customer</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Amount (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>GST (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.invoices && reportData.invoices.length > 0 ? (
                                    reportData.invoices.map((item, index) => (
                                        <tr key={index}>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.id || 'N/A'}</td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.customer || 'Unknown'}</td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {(item.amount || 0).toLocaleString('en-IN')}
                                            </td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                                {(item.gst || 0).toLocaleString('en-IN')}
                                            </td>
                                            <td style={{ padding: '10px', border: '1px solid #ddd' }}>
                                                <span style={{ 
                                                    padding: '4px 8px', 
                                                    borderRadius: '4px',
                                                    backgroundColor: item.status === 'Paid' ? '#4caf50' : '#ff9800',
                                                    color: 'white',
                                                    fontSize: '12px'
                                                }}>
                                                    {item.status || 'Pending'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                                            No invoice data available for the selected period
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )
            case 6: // Expense Details
                return (
                    <div style={{ padding: '20px' }}>
                        <h3>Expense Details</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ backgroundColor: '#f5f5f5' }}>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Category</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>Amount (₹)</th>
                                    <th style={{ padding: '10px', border: '1px solid #ddd' }}>GST (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.expenses.map((item, index) => (
                                    <tr key={index}>
                                        <td style={{ padding: '10px', border: '1px solid #ddd' }}>{item.category}</td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {item.amount.toLocaleString('en-IN')}
                                        </td>
                                        <td style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'right' }}>
                                            {item.gst.toLocaleString('en-IN')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            default:
                return <div>Select a tab</div>
        }
    }

    return (
        <div style={{ padding: '20px', backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h1 style={{ margin: '0 0 20px 0', color: '#333' }}>CA Reports Dashboard</h1>
                    
                    {/* Date Filters */}
                    <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
                        <select 
                            value={dateFilter} 
                            onChange={(e) => setDateFilter(e.target.value)}
                            style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
                        >
                            <option value="week">This Week</option>
                            <option value="month">This Month</option>
                            <option value="year">This Year</option>
                            <option value="custom">Custom Range</option>
                        </select>
                        
                        {dateFilter === 'custom' && (
                            <>
                                <input
                                    type="date"
                                    value={customDateRange.startDate}
                                    onChange={(e) => setCustomDateRange({...customDateRange, startDate: e.target.value})}
                                    style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
                                />
                                <input
                                    type="date"
                                    value={customDateRange.endDate}
                                    onChange={(e) => setCustomDateRange({...customDateRange, endDate: e.target.value})}
                                    style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
                                />
                            </>
                        )}
                        
                        <button 
                            onClick={fetchCAReportData}
                            disabled={loading}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: loading ? '#ccc' : '#2196f3', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: loading ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            {loading ? 'Loading...' : 'Refresh'}
                        </button>
                    </div>

                    {/* Export Options */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button 
                            onClick={() => handleExport('pdf')}
                            disabled={loading}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: loading ? '#ccc' : '#f44336', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: loading ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            📄 Download PDF
                        </button>
                        <button 
                            onClick={() => handleExport('xlsx')}
                            disabled={loading}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: loading ? '#ccc' : '#4caf50', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: loading ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            📊 Download Excel
                        </button>
                        <button 
                            onClick={() => handleExport('csv')}
                            disabled={loading}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: loading ? '#ccc' : '#ff9800', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: loading ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            📋 Download CSV
                        </button>
                        
                        <input
                            type="email"
                            placeholder="CA Email"
                            value={caEmail}
                            onChange={(e) => setCaEmail(e.target.value)}
                            style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px', marginLeft: '20px' }}
                        />
                        <button 
                            onClick={handleEmailSend}
                            disabled={loading || !caEmail}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: (loading || !caEmail) ? '#ccc' : '#9c27b0', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: (loading || !caEmail) ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            📧 Email
                        </button>
                        
                        <input
                            type="tel"
                            placeholder="WhatsApp Number"
                            value={caWhatsApp}
                            onChange={(e) => setCaWhatsApp(e.target.value)}
                            style={{ padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
                        />
                        <button 
                            onClick={handleWhatsAppSend}
                            disabled={loading || !caWhatsApp}
                            style={{ 
                                padding: '8px 16px', 
                                backgroundColor: (loading || !caWhatsApp) ? '#ccc' : '#25d366', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px', 
                                cursor: (loading || !caWhatsApp) ? 'not-allowed' : 'pointer' 
                            }}
                        >
                            📱 WhatsApp
                        </button>
                    </div>
                </div>

                {/* Loading Indicator */}
                {loading && (
                    <div style={{ 
                        backgroundColor: 'white', 
                        padding: '20px', 
                        borderRadius: '8px', 
                        marginBottom: '20px', 
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                        textAlign: 'center',
                        color: '#666'
                    }}>
                        Loading CA Reports data...
                    </div>
                )}

                {/* Summary Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total Revenue</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#4caf50' }}>
                            ₹{reportData.summary.totalRevenue.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total Expenses</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#f44336' }}>
                            ₹{reportData.summary.totalExpenses.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Net Profit</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#2196f3' }}>
                            ₹{reportData.summary.netProfit.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total GST</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#ff9800' }}>
                            ₹{reportData.summary.totalGST.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total TDS</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#9c27b0' }}>
                            ₹{reportData.summary.totalTDS.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Pending Payments</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#e91e63' }}>
                            ₹{reportData.summary.pendingPayments.toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total Payments Received</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#2e7d32' }}>
                            ₹{(reportData.summary.totalPaymentsReceived || 0).toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                        <h3 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Total Invoices</h3>
                        <p style={{ margin: '0', fontSize: '24px', fontWeight: 'bold', color: '#3f51b5' }}>
                            {reportData.summary.totalInvoices || (reportData.invoices ? reportData.invoices.length : 0)}
                        </p>
                    </div>
                </div>

                {/* Tabs */}
                <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <div style={{ display: 'flex', borderBottom: '1px solid #ddd', overflowX: 'auto' }}>
                        {['P&L Statement', 'Balance Sheet', 'GST Reports', 'TDS Reports', 'Cash Flow', 'Invoice Details', 'Expense Details'].map((tab, index) => (
                            <button
                                key={index}
                                onClick={() => setActiveTab(index)}
                                style={{
                                    padding: '15px 20px',
                                    border: 'none',
                                    backgroundColor: activeTab === index ? '#2196f3' : 'transparent',
                                    color: activeTab === index ? 'white' : '#666',
                                    cursor: 'pointer',
                                    borderBottom: activeTab === index ? '2px solid #2196f3' : 'none',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                    
                    {tabContent()}
                </div>
            </div>
        </div>
    )
}

export default CAReports
