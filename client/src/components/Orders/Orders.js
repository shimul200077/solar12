import React, { useState, useEffect } from 'react'
import { Container, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Grid, Select, MenuItem, FormControl, InputLabel } from '@material-ui/core'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Visibility as ViewIcon } from '@material-ui/icons'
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
        background: 'linear-gradient(45deg, #FF6B35 30%, #F7931E 90%)',
        border: 0,
        borderRadius: 3,
        boxShadow: '0 3px 5px 2px rgba(255, 107, 53, .3)',
        color: 'white',
        height: 48,
        padding: '0 30px',
    }
}))

const Orders = () => {
    const classes = useStyles()
    const [orders, setOrders] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentOrder, setCurrentOrder] = useState({
        orderNumber: '',
        customer: { name: '', email: '', phone: '', address: '' },
        items: [],
        status: 'New',
        orderDate: new Date().toISOString().split('T')[0],
        expectedDelivery: '',
        notes: ''
    })

    useEffect(() => {
        fetchOrders()
    }, [])

    const fetchOrders = async () => {
        try {
            const response = await fetch('/api/orders')
            if (response.ok) {
                const data = await response.json()
                setOrders(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching orders:', error)
        }
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'New': return 'default'
            case 'Confirmed': return 'primary'
            case 'In Progress': return 'secondary'
            case 'Shipped': return 'primary'
            case 'Delivered': return 'primary'
            case 'Cancelled': return 'secondary'
            default: return 'default'
        }
    }

    const handleSubmit = async () => {
        try {
            // Ensure items array exists and has default structure
            const orderData = {
                ...currentOrder,
                items: currentOrder.items || []
            }
            
            const url = editMode ? `/api/orders/${currentOrder._id}` : '/api/orders'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderData)
            })

            if (response.ok) {
                const result = await response.json()
                console.log('Order saved successfully:', result)
                fetchOrders()
                handleClose()
                alert(editMode ? 'Order updated successfully!' : 'Order created successfully!')
            } else {
                const error = await response.json()
                console.error('Error response:', error)
                alert(`Error: ${error.message || 'Failed to save order'}`)
            }
        } catch (error) {
            console.error('Error saving order:', error)
            alert('Network error occurred. Please try again.')
        }
    }

    const handleEdit = (order) => {
        setCurrentOrder(order)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this order?')) {
            try {
                const response = await fetch(`/api/orders/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchOrders()
                }
            } catch (error) {
                console.error('Error deleting order:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentOrder({
            orderNumber: '',
            customer: { name: '', email: '', phone: '', address: '' },
            items: [],
            status: 'New',
            orderDate: new Date().toISOString().split('T')[0],
            expectedDelivery: '',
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
                        Orders Management
                    </Typography>
                    <Button
                        className={classes.addButton}
                        startIcon={<AddIcon />}
                        onClick={handleAdd}
                    >
                        New Order
                    </Button>
                </div>

                <TableContainer component={Paper} className={classes.tableContainer}>
                    <Table>
                        <TableHead>
                            <TableRow style={{ backgroundColor: '#f5f5f5' }}>
                                <TableCell><strong>Order No.</strong></TableCell>
                                <TableCell><strong>Customer</strong></TableCell>
                                <TableCell><strong>Order Date</strong></TableCell>
                                <TableCell><strong>Expected Delivery</strong></TableCell>
                                <TableCell><strong>Amount</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                <TableCell><strong>Actions</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {orders.map((order) => (
                                <TableRow key={order._id}>
                                    <TableCell>{order.orderNumber}</TableCell>
                                    <TableCell>{order.customer?.name}</TableCell>
                                    <TableCell>{new Date(order.orderDate).toLocaleDateString('en-IN')}</TableCell>
                                    <TableCell>{order.expectedDelivery ? new Date(order.expectedDelivery).toLocaleDateString('en-IN') : '-'}</TableCell>
                                    <TableCell>₹{order.pricing?.grandTotal?.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <Chip 
                                            label={order.status} 
                                            color={getStatusColor(order.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton onClick={() => handleEdit(order)} size="small">
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton onClick={() => handleDelete(order._id)} size="small">
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {orders.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center">
                                        <Typography variant="body2" color="textSecondary">
                                            No orders found. Click "New Order" to create one.
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                    <DialogTitle>{editMode ? 'Edit Order' : 'New Order'}</DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Order Number"
                                    value={currentOrder.orderNumber}
                                    onChange={(e) => setCurrentOrder({...currentOrder, orderNumber: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <FormControl fullWidth>
                                    <InputLabel>Status</InputLabel>
                                    <Select
                                        value={currentOrder.status}
                                        onChange={(e) => setCurrentOrder({...currentOrder, status: e.target.value})}
                                    >
                                        <MenuItem value="New">New</MenuItem>
                                        <MenuItem value="Confirmed">Confirmed</MenuItem>
                                        <MenuItem value="In Progress">In Progress</MenuItem>
                                        <MenuItem value="Shipped">Shipped</MenuItem>
                                        <MenuItem value="Delivered">Delivered</MenuItem>
                                        <MenuItem value="Cancelled">Cancelled</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Name"
                                    value={currentOrder.customer?.name || ''}
                                    onChange={(e) => setCurrentOrder({
                                        ...currentOrder, 
                                        customer: {...currentOrder.customer, name: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Customer Email"
                                    value={currentOrder.customer?.email || ''}
                                    onChange={(e) => setCurrentOrder({
                                        ...currentOrder, 
                                        customer: {...currentOrder.customer, email: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Order Date"
                                    type="date"
                                    value={currentOrder.orderDate}
                                    onChange={(e) => setCurrentOrder({...currentOrder, orderDate: e.target.value})}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Expected Delivery"
                                    type="date"
                                    value={currentOrder.expectedDelivery}
                                    onChange={(e) => setCurrentOrder({...currentOrder, expectedDelivery: e.target.value})}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Notes"
                                    multiline
                                    rows={3}
                                    value={currentOrder.notes}
                                    onChange={(e) => setCurrentOrder({...currentOrder, notes: e.target.value})}
                                />
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button onClick={handleSubmit} variant="contained" color="primary">
                            {editMode ? 'Update' : 'Create'}
                        </Button>
                    </DialogActions>
                </Dialog>
            </Container>
        </div>
    )
}

export default Orders
