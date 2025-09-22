import React, { useState, useEffect } from 'react'
import { Container, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Grid, Select, MenuItem, FormControl, InputLabel } from '@material-ui/core'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Receipt as ReceiptIcon } from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing(3),
        padding: theme.spacing(2),
        backgroundColor: 'white',
        borderRadius: theme.spacing(1),
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    tableContainer: {
        backgroundColor: 'white',
        borderRadius: theme.spacing(1),
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    addButton: {
        background: 'linear-gradient(45deg, #4CAF50 30%, #45a049 90%)',
        border: 0,
        borderRadius: 3,
        boxShadow: '0 3px 5px 2px rgba(76, 175, 80, .3)',
        color: 'white',
        height: 48,
        padding: '0 30px',
    }
}))

const Payments = () => {
    const classes = useStyles()
    const [payments, setPayments] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentPayment, setCurrentPayment] = useState({
        paymentNumber: '',
        invoiceId: '',
        customer: { name: '', email: '' },
        amount: '',
        paymentMethod: 'Cash',
        paymentDate: new Date().toISOString().split('T')[0],
        status: 'Received',
        transactionId: '',
        notes: ''
    })

    useEffect(() => {
        fetchPayments()
    }, [])

    const fetchPayments = async () => {
        try {
            const response = await fetch('/api/payments')
            if (response.ok) {
                const data = await response.json()
                setPayments(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching payments:', error)
        }
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Received': return 'primary'
            case 'Pending': return 'default'
            case 'Bounced': return 'secondary'
            case 'Cancelled': return 'secondary'
            default: return 'default'
        }
    }

    const getMethodColor = (method) => {
        switch (method) {
            case 'Cash': return 'primary'
            case 'Bank Transfer': return 'secondary'
            case 'UPI': return 'primary'
            case 'Card': return 'default'
            case 'Cheque': return 'default'
            default: return 'default'
        }
    }

    const handleSubmit = async () => {
        try {
            // Validate required fields
            if (!currentPayment.paymentNumber || !currentPayment.amount || !currentPayment.customer?.name) {
                alert('Please fill in all required fields: Payment Number, Amount, and Customer Name')
                return
            }

            console.log('Submitting payment:', currentPayment)
            
            // Prepare payment data with proper structure
            const paymentData = {
                ...currentPayment,
                amount: parseFloat(currentPayment.amount) || 0,
                customer: {
                    name: currentPayment.customer?.name || '',
                    email: currentPayment.customer?.email || ''
                }
            }
            
            // Remove empty invoiceId to avoid ObjectId validation error
            if (!paymentData.invoiceId || paymentData.invoiceId === '') {
                delete paymentData.invoiceId
            }
            
            const url = editMode ? `/api/payments/${currentPayment._id}` : '/api/payments'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(paymentData)
            })

            console.log('Response status:', response.status)
            
            if (response.ok) {
                const result = await response.json()
                console.log('Payment saved successfully:', result)
                alert('Payment recorded successfully!')
                fetchPayments()
                handleClose()
            } else {
                const errorData = await response.json()
                console.error('Error response:', errorData)
                alert(`Error: ${errorData.message || 'Failed to save payment'}`)
            }
        } catch (error) {
            console.error('Error saving payment:', error)
            alert(`Network error: ${error.message}`)
        }
    }

    const handleEdit = (payment) => {
        setCurrentPayment(payment)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this payment record?')) {
            try {
                const response = await fetch(`/api/payments/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchPayments()
                }
            } catch (error) {
                console.error('Error deleting payment:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentPayment({
            paymentNumber: '',
            invoiceId: '',
            customer: { name: '', email: '' },
            amount: '',
            paymentMethod: 'Cash',
            paymentDate: new Date().toISOString().split('T')[0],
            status: 'Received',
            transactionId: '',
            notes: ''
        })
    }

    const handleAdd = () => {
        setEditMode(false)
        setOpen(true)
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="lg">
                <div className={classes.header}>
                    <Typography variant="h4" component="h1">
                        Payment Tracking
                    </Typography>
                    <Button
                        className={classes.addButton}
                        startIcon={<AddIcon />}
                        onClick={handleAdd}
                    >
                        Record Payment
                    </Button>
                </div>

                <TableContainer component={Paper} className={classes.tableContainer}>
                    <Table>
                        <TableHead>
                            <TableRow style={{ backgroundColor: '#f5f5f5' }}>
                                <TableCell><strong>Payment No.</strong></TableCell>
                                <TableCell><strong>Customer</strong></TableCell>
                                <TableCell><strong>Amount</strong></TableCell>
                                <TableCell><strong>Method</strong></TableCell>
                                <TableCell><strong>Date</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                <TableCell><strong>Actions</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {payments.map((payment) => (
                                <TableRow key={payment._id}>
                                    <TableCell>{payment.paymentNumber}</TableCell>
                                    <TableCell>{payment.customer?.name}</TableCell>
                                    <TableCell>₹{payment.amount?.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <Chip 
                                            label={payment.paymentMethod} 
                                            color={getMethodColor(payment.paymentMethod)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>{new Date(payment.paymentDate).toLocaleDateString('en-IN')}</TableCell>
                                    <TableCell>
                                        <Chip 
                                            label={payment.status} 
                                            color={getStatusColor(payment.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton onClick={() => handleEdit(payment)} size="small">
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton onClick={() => handleDelete(payment._id)} size="small">
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {payments.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center">
                                        <Typography variant="body2" color="textSecondary">
                                            No payment records found. Click "Record Payment" to add one.
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                    <DialogTitle>{editMode ? 'Edit Payment' : 'Record New Payment'}</DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Payment Number"
                                    value={currentPayment.paymentNumber}
                                    onChange={(e) => setCurrentPayment({...currentPayment, paymentNumber: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Amount"
                                    type="number"
                                    value={currentPayment.amount}
                                    onChange={(e) => setCurrentPayment({...currentPayment, amount: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Name"
                                    value={currentPayment.customer?.name || ''}
                                    onChange={(e) => setCurrentPayment({
                                        ...currentPayment, 
                                        customer: {...currentPayment.customer, name: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Email"
                                    value={currentPayment.customer?.email || ''}
                                    onChange={(e) => setCurrentPayment({
                                        ...currentPayment, 
                                        customer: {...currentPayment.customer, email: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Payment Method</InputLabel>
                                    <Select
                                        value={currentPayment.paymentMethod}
                                        onChange={(e) => setCurrentPayment({...currentPayment, paymentMethod: e.target.value})}
                                    >
                                        <MenuItem value="Cash">Cash</MenuItem>
                                        <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                                        <MenuItem value="UPI">UPI</MenuItem>
                                        <MenuItem value="Card">Card</MenuItem>
                                        <MenuItem value="Cheque">Cheque</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Status</InputLabel>
                                    <Select
                                        value={currentPayment.status}
                                        onChange={(e) => setCurrentPayment({...currentPayment, status: e.target.value})}
                                    >
                                        <MenuItem value="Received">Received</MenuItem>
                                        <MenuItem value="Pending">Pending</MenuItem>
                                        <MenuItem value="Bounced">Bounced</MenuItem>
                                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Payment Date"
                                    type="date"
                                    value={currentPayment.paymentDate}
                                    onChange={(e) => setCurrentPayment({...currentPayment, paymentDate: e.target.value})}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Transaction ID"
                                    value={currentPayment.transactionId}
                                    onChange={(e) => setCurrentPayment({...currentPayment, transactionId: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Notes"
                                    multiline
                                    rows={3}
                                    value={currentPayment.notes}
                                    onChange={(e) => setCurrentPayment({...currentPayment, notes: e.target.value})}
                                />
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button onClick={handleSubmit} variant="contained" color="primary">
                            {editMode ? 'Update' : 'Record'}
                        </Button>
                    </DialogActions>
                </Dialog>
            </Container>
        </div>
    )
}

export default Payments
