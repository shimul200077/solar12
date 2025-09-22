import React, { useState } from 'react'
import { 
    Container, 
    Grid, 
    Paper, 
    Typography, 
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Chip,
    Card,
    CardContent,
    Box,
    Select,
    MenuItem,
    FormControl,
    InputLabel
} from '@material-ui/core'
import { 
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Email as EmailIcon,
    GetApp as DownloadIcon,
    Visibility as ViewIcon
} from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh',
        maxWidth: '1500px',
        margin: '0 auto'
    },
    header: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: theme.spacing(3),
        borderRadius: theme.spacing(1),
        marginBottom: theme.spacing(3)
    },
    rateCard: {
        marginBottom: theme.spacing(2),
        '&:hover': {
            boxShadow: theme.shadows[4]
        }
    },
    profitChip: {
        backgroundColor: '#4caf50',
        color: 'white'
    }
}))

const DealerRates = () => {
    const classes = useStyles()
    const API = (process && process.env && process.env.REACT_APP_API) || ''
    const [open, setOpen] = useState(false)
    const [quotationOpen, setQuotationOpen] = useState(false)
    const [editingRate, setEditingRate] = useState(null)
    
    const [rateForm, setRateForm] = useState({
        dealerName: '',
        category: '',
        productName: '',
        brand: '',
        model: '',
        capacity: '',
        dealerRate: 0,
        sellingRate: 0,
        margin: 0,
        marginPercent: 0,
        warranty: '',
        availability: 'In Stock',
        minOrderQty: 1,
        description: ''
    })

    const [quotationForm, setQuotationForm] = useState({
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        customerAddress: '',
        selectedProducts: [],
        totalAmount: 0,
        discount: 0,
        finalAmount: 0,
        fromEmail: '' // Remove hardcoded email - should be fetched from user profile
    })

    const [selectedItems, setSelectedItems] = useState([])

    const [dealerRates, setDealerRates] = useState([])

    const categories = ['Solar Panels', 'Inverters', 'Mounting Structures', 'Cables & Accessories', 'Batteries', 'Monitoring Systems']
    const dealers = [] // Remove hardcoded dealer names - should be fetched from database

    const calculateMargin = (dealerRate, sellingRate) => {
        const margin = sellingRate - dealerRate
        const marginPercent = dealerRate > 0 ? ((margin / dealerRate) * 100).toFixed(1) : 0
        return { margin, marginPercent }
    }

    const handleRateSubmit = () => {
        const { margin, marginPercent } = calculateMargin(rateForm.dealerRate, rateForm.sellingRate)
        const updatedForm = { ...rateForm, margin, marginPercent }
        
        if (editingRate) {
            setDealerRates(dealerRates.map(rate => 
                rate.id === editingRate.id ? { ...updatedForm, id: editingRate.id } : rate
            ))
        } else {
            setDealerRates([...dealerRates, { ...updatedForm, id: Date.now() }])
        }
        handleClose()
    }

    const handleEdit = (rate) => {
        setEditingRate(rate)
        setRateForm(rate)
        setOpen(true)
    }

    const handleDelete = (id) => {
        setDealerRates(dealerRates.filter(rate => rate.id !== id))
    }

    const handleClose = () => {
        setOpen(false)
        setEditingRate(null)
        setRateForm({
            dealerName: '',
            category: '',
            productName: '',
            brand: '',
            model: '',
            capacity: '',
            dealerRate: 0,
            sellingRate: 0,
            margin: 0,
            marginPercent: 0,
            warranty: '',
            availability: 'In Stock',
            minOrderQty: 1,
            description: ''
        })
    }

    const handleItemSelection = (rateId) => {
        setSelectedItems(prev => 
            prev.includes(rateId) 
                ? prev.filter(id => id !== rateId)
                : [...prev, rateId]
        )
    }

    const generateBulkQuotation = () => {
        const selectedRates = dealerRates.filter(rate => selectedItems.includes(rate.id))
        if (selectedRates.length === 0) {
            alert('Please select at least one product')
            return
        }
        setQuotationForm({
            ...quotationForm,
            selectedProducts: selectedRates,
            totalAmount: selectedRates.reduce((sum, rate) => sum + rate.sellingRate, 0)
        })
        setQuotationOpen(true)
    }

    const generateQuotation = (selectedRates) => {
        setQuotationForm({
            ...quotationForm,
            selectedProducts: selectedRates,
            totalAmount: selectedRates.reduce((sum, rate) => sum + rate.sellingRate, 0)
        })
        setQuotationOpen(true)
    }

    const downloadQuotationExcel = () => {
        const today = new Date().toLocaleDateString()
        const quotationNo = `QT-${Date.now().toString().slice(-6)}`
        
        // Create professional Excel-ready CSV with formulas
        const csvContent = [
            ['SOLAR INSTALLATION QUOTATION', '', '', '', '', ''],
            ['Quotation No:', quotationNo, '', 'Date:', today, ''],
            ['', '', '', '', '', ''],
            ['CUSTOMER INFORMATION', '', '', '', '', ''],
            ['Name:', quotationForm.customerName, '', 'Email:', quotationForm.customerEmail, ''],
            ['Phone:', quotationForm.customerPhone, '', 'Address:', quotationForm.customerAddress, ''],
            ['', '', '', '', '', ''],
            ['PRODUCT DETAILS', '', '', '', '', ''],
            ['S.No', 'Product Name', 'Brand & Model', 'Capacity', 'Quantity', 'Unit Rate (₹)', 'Total Amount (₹)'],
            ...quotationForm.selectedProducts.map((product, index) => [
                index + 1,
                product.productName,
                `${product.brand} ${product.model}`,
                product.capacity,
                1, // Default quantity
                product.sellingRate,
                `=E${10 + index}*F${10 + index}` // Excel formula for automatic calculation
            ]),
            ['', '', '', '', '', '', ''],
            ['', '', '', '', 'SUBTOTAL:', '', `=SUM(G10:G${9 + quotationForm.selectedProducts.length})`],
            ['', '', '', '', `DISCOUNT (${quotationForm.discount}%):`, '', `=G${11 + quotationForm.selectedProducts.length}*${quotationForm.discount/100}`],
            ['', '', '', '', 'TAX (18% GST):', '', `=(G${11 + quotationForm.selectedProducts.length}-G${12 + quotationForm.selectedProducts.length})*0.18`],
            ['', '', '', '', 'TOTAL AMOUNT:', '', `=G${11 + quotationForm.selectedProducts.length}-G${12 + quotationForm.selectedProducts.length}+G${13 + quotationForm.selectedProducts.length}`],
            ['', '', '', '', '', '', ''],
            ['TERMS & CONDITIONS:', '', '', '', '', ''],
            ['1. Prices are valid for 30 days from quotation date', '', '', '', '', ''],
            ['2. Installation charges included', '', '', '', '', ''],
            ['3. 1 Year comprehensive warranty', '', '', '', '', ''],
            ['4. Payment: 50% advance, 50% on completion', '', '', '', '', ''],
            ['', '', '', '', '', ''],
            ['Thank you for choosing our solar solutions!', '', '', '', '', ''],
            ['Generated on:', today, '', 'Valid until:', new Date(Date.now() + 30*24*60*60*1000).toLocaleDateString(), '']
        ]
        
        // Convert to CSV with proper Excel formatting
        const csvString = csvContent.map(row => 
            row.map(cell => {
                if (typeof cell === 'string' && cell.startsWith('=')) {
                    return cell // Keep formulas as-is
                }
                return `"${cell || ''}"`
            }).join(',')
        ).join('\n')
        
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `Solar_Quotation_${quotationForm.customerName || 'Customer'}_${quotationNo}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
    }

    const sendQuotationEmail = async () => {
        try {
            // Call backend API to send email via Nodemailer
            const response = await fetch(`${API}/api/email/send-quotation`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    customerName: quotationForm.customerName,
                    customerEmail: quotationForm.customerEmail,
                    customerPhone: quotationForm.customerPhone,
                    customerAddress: quotationForm.customerAddress,
                    selectedProducts: quotationForm.selectedProducts,
                    totalAmount: quotationForm.totalAmount,
                    discount: quotationForm.discount
                })
            });

            const result = await response.json();

            if (result.success) {
                alert(`✅ Email sent successfully via Nodemailer!
                
From: shradha22899@gmail.com
To: ${quotationForm.customerEmail}
Subject: Solar Installation Quotation - ${quotationForm.customerName}

📧 Professional quotation delivered directly to customer's inbox
Message ID: ${result.messageId}`);
            } else {
                alert(`❌ Failed to send email: ${result.message}`);
            }
        } catch (error) {
            console.error('Email sending error:', error);
            alert(`❌ Failed to send email. Please check if server is running.
Error: ${error.message}`);
        }
        
        setQuotationOpen(false);
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="xl">
                {/* Header */}
                <Paper className={classes.header}>
                    <Grid container justifyContent="space-between" alignItems="center">
                        <Grid item>
                            <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                Dealer Rate Management
                            </Typography>
                            <Typography variant="subtitle1">
                                Manage dealer rates and generate customer quotations
                            </Typography>
                        </Grid>
                        <Grid item>
                            <Button
                                variant="contained"
                                color="secondary"
                                startIcon={<AddIcon />}
                                onClick={() => setOpen(true)}
                                style={{ backgroundColor: 'white', color: '#667eea', marginRight: 8 }}
                            >
                                Add Rate
                            </Button>
                            <Button
                                variant="contained"
                                startIcon={<EmailIcon />}
                                onClick={() => generateQuotation(dealerRates.slice(0, 2))}
                                style={{ backgroundColor: '#4caf50', color: 'white' }}
                            >
                                Generate Quotation
                            </Button>
                        </Grid>
                    </Grid>
                </Paper>

                {/* Stats Cards */}
                <Grid container spacing={3} style={{ marginBottom: 24 }}>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <Typography variant="h4" style={{ fontWeight: 'bold', color: '#667eea' }}>
                                    {dealerRates.length}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Total Products
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <Typography variant="h4" style={{ fontWeight: 'bold', color: '#4caf50' }}>
                                    {dealerRates.length > 0 ? (dealerRates.reduce((sum, r) => sum + r.marginPercent, 0) / dealerRates.length).toFixed(1) : 0}%
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Avg Margin
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                {/* Rates Table */}
                <Paper style={{ padding: 24 }}>
                    <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                        Product Rate Directory
                    </Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell><strong>Product Details</strong></TableCell>
                                    <TableCell><strong>Dealer</strong></TableCell>
                                    <TableCell><strong>Dealer Rate</strong></TableCell>
                                    <TableCell><strong>Selling Rate</strong></TableCell>
                                    <TableCell><strong>Margin</strong></TableCell>
                                    <TableCell><strong>Availability</strong></TableCell>
                                    <TableCell><strong>Actions</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {dealerRates.map((rate) => (
                                    <TableRow key={rate.id}>
                                        <TableCell>
                                            <Typography variant="body2" style={{ fontWeight: 'bold' }}>
                                                {rate.productName}
                                            </Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                {rate.brand} - {rate.model} ({rate.capacity})
                                            </Typography>
                                        </TableCell>
                                        <TableCell>{rate.dealerName}</TableCell>
                                        <TableCell>₹{rate.dealerRate.toLocaleString()}</TableCell>
                                        <TableCell>₹{rate.sellingRate.toLocaleString()}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={`₹${rate.margin.toLocaleString()} (${rate.marginPercent}%)`}
                                                size="small"
                                                className={classes.profitChip}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Chip 
                                                label={rate.availability} 
                                                size="small" 
                                                color={rate.availability === 'In Stock' ? 'primary' : 'secondary'}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <IconButton size="small" onClick={() => handleEdit(rate)} color="primary">
                                                <EditIcon />
                                            </IconButton>
                                            <IconButton size="small" onClick={() => handleDelete(rate.id)} color="secondary">
                                                <DeleteIcon />
                                            </IconButton>
                                            <IconButton size="small" onClick={() => generateQuotation([rate])}>
                                                <EmailIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>

                {/* Add/Edit Rate Dialog */}
                <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                    <DialogTitle>
                        {editingRate ? 'Edit Product Rate' : 'Add New Product Rate'}
                    </DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Dealer Name</InputLabel>
                                    <Select
                                        value={rateForm.dealerName}
                                        onChange={(e) => setRateForm({...rateForm, dealerName: e.target.value})}
                                    >
                                        {dealers.map((dealer) => (
                                            <MenuItem key={dealer} value={dealer}>{dealer}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Category</InputLabel>
                                    <Select
                                        value={rateForm.category}
                                        onChange={(e) => setRateForm({...rateForm, category: e.target.value})}
                                    >
                                        {categories.map((cat) => (
                                            <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Product Name"
                                    value={rateForm.productName}
                                    onChange={(e) => setRateForm({...rateForm, productName: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Brand"
                                    value={rateForm.brand}
                                    onChange={(e) => setRateForm({...rateForm, brand: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Model"
                                    value={rateForm.model}
                                    onChange={(e) => setRateForm({...rateForm, model: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Capacity"
                                    value={rateForm.capacity}
                                    onChange={(e) => setRateForm({...rateForm, capacity: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Dealer Rate (₹)"
                                    type="number"
                                    value={rateForm.dealerRate}
                                    onChange={(e) => setRateForm({...rateForm, dealerRate: Number(e.target.value)})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Selling Rate (₹)"
                                    type="number"
                                    value={rateForm.sellingRate}
                                    onChange={(e) => setRateForm({...rateForm, sellingRate: Number(e.target.value)})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Warranty"
                                    value={rateForm.warranty}
                                    onChange={(e) => setRateForm({...rateForm, warranty: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Availability</InputLabel>
                                    <Select
                                        value={rateForm.availability}
                                        onChange={(e) => setRateForm({...rateForm, availability: e.target.value})}
                                    >
                                        <MenuItem value="In Stock">In Stock</MenuItem>
                                        <MenuItem value="Out of Stock">Out of Stock</MenuItem>
                                        <MenuItem value="Limited Stock">Limited Stock</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Description"
                                    multiline
                                    rows={3}
                                    value={rateForm.description}
                                    onChange={(e) => setRateForm({...rateForm, description: e.target.value})}
                                />
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button onClick={handleRateSubmit} variant="contained" color="primary">
                            {editingRate ? 'Update' : 'Add'} Rate
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Quotation Dialog */}
                <Dialog open={quotationOpen} onClose={() => setQuotationOpen(false)} maxWidth="md" fullWidth>
                    <DialogTitle>Generate Customer Quotation</DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Name"
                                    value={quotationForm.customerName}
                                    onChange={(e) => setQuotationForm({...quotationForm, customerName: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Email"
                                    value={quotationForm.customerEmail}
                                    onChange={(e) => setQuotationForm({...quotationForm, customerEmail: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Phone"
                                    value={quotationForm.customerPhone}
                                    onChange={(e) => setQuotationForm({...quotationForm, customerPhone: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Discount (%)"
                                    type="number"
                                    value={quotationForm.discount}
                                    onChange={(e) => setQuotationForm({...quotationForm, discount: Number(e.target.value)})}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Customer Address"
                                    multiline
                                    rows={2}
                                    value={quotationForm.customerAddress}
                                    onChange={(e) => setQuotationForm({...quotationForm, customerAddress: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <Typography variant="h6" style={{ marginTop: 16, marginBottom: 8 }}>
                                    Selected Products
                                </Typography>
                                {quotationForm.selectedProducts.map((product, index) => (
                                    <Box key={index} style={{ padding: 8, border: '1px solid #ddd', marginBottom: 8, borderRadius: 4 }}>
                                        <Typography variant="body2" style={{ fontWeight: 'bold' }}>
                                            {product.productName} - {product.brand} {product.model}
                                        </Typography>
                                        <Typography variant="caption">
                                            Rate: ₹{product.sellingRate.toLocaleString()}
                                        </Typography>
                                    </Box>
                                ))}
                                <Typography variant="h6" style={{ marginTop: 16 }}>
                                    Total Amount: ₹{quotationForm.totalAmount.toLocaleString()}
                                </Typography>
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setQuotationOpen(false)}>Cancel</Button>
                        <Button 
                            startIcon={<DownloadIcon />} 
                            variant="outlined" 
                            color="primary"
                            onClick={downloadQuotationExcel}
                        >
                            Download Excel
                        </Button>
                        <Button 
                            onClick={sendQuotationEmail} 
                            variant="contained" 
                            color="primary"
                            startIcon={<EmailIcon />}
                        >
                            Send Email
                        </Button>
                    </DialogActions>
                </Dialog>
            </Container>
        </div>
    )
}

export default DealerRates
