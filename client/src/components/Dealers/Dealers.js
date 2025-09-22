import React, { useState, useEffect } from 'react'
import {
    Container,
    Paper,
    Typography,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Chip,
    Box,
    Grid,
    Card,
    CardContent
} from '@material-ui/core'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Phone as PhoneIcon, Email as EmailIcon } from '@material-ui/icons'

const Dealers = () => {
    const [dealers, setDealers] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentDealer, setCurrentDealer] = useState({
        dealerName: '',
        firmName: '',
        contactPerson: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        gstNumber: '',
        panNumber: '',
        dealerType: 'Supplier',
        status: 'Active',
        creditLimit: 0,
        paymentTerms: '30 days',
        notes: ''
    })

    useEffect(() => {
        fetchDealers()
    }, [])

    const fetchDealers = async () => {
        try {
            const response = await fetch('/api/dealers')
            if (response.ok) {
                const data = await response.json()
                setDealers(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching dealers:', error)
        }
    }

    const handleSubmit = async () => {
        try {
            if (!currentDealer.dealerCode || !currentDealer.companyName) {
                alert('Please fill in all required fields: Dealer Code and Company Name')
                return
            }

            const dealerData = {
                ...currentDealer,
                creditLimit: parseFloat(currentDealer.creditLimit) || 0
            }
            
            const url = editMode ? `/api/dealers/${currentDealer._id}` : '/api/dealers'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dealerData)
            })

            if (response.ok) {
                alert('Dealer saved successfully!')
                fetchDealers()
                handleClose()
            } else {
                const errorData = await response.json()
                alert(`Error: ${errorData.message || 'Failed to save dealer'}`)
            }
        } catch (error) {
            console.error('Error saving dealer:', error)
            alert(`Network error: ${error.message}`)
        }
    }

    const handleEdit = (dealer) => {
        setCurrentDealer(dealer)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this dealer?')) {
            try {
                const response = await fetch(`/api/dealers/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchDealers()
                }
            } catch (error) {
                console.error('Error deleting dealer:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentDealer({
            dealerCode: '',
            companyName: '',
            contactPerson: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            pincode: '',
            gstNumber: '',
            panNumber: '',
            dealerType: 'Supplier',
            status: 'Active',
            creditLimit: 0,
            paymentTerms: '30 days',
            notes: ''
        })
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Active': return 'primary'
            case 'Inactive': return 'default'
            case 'Blocked': return 'secondary'
            default: return 'default'
        }
    }

    const getTypeColor = (type) => {
        switch (type) {
            case 'Supplier': return 'primary'
            case 'Distributor': return 'secondary'
            case 'Manufacturer': return 'default'
            default: return 'default'
        }
    }

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Dealers & Suppliers
                </Typography>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    onClick={() => setOpen(true)}
                >
                    Add Dealer
                </Button>
            </Box>

            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Dealers
                            </Typography>
                            <Typography variant="h5">
                                {dealers.length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Active
                            </Typography>
                            <Typography variant="h5">
                                {dealers.filter(d => d.status === 'Active').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Suppliers
                            </Typography>
                            <Typography variant="h5">
                                {dealers.filter(d => d.dealerType === 'Supplier').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Distributors
                            </Typography>
                            <Typography variant="h5">
                                {dealers.filter(d => d.dealerType === 'Distributor').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            <Paper>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Dealer Name</TableCell>
                                <TableCell> Firm Name </TableCell>
                                <TableCell>Contact Person</TableCell>
                                <TableCell>Phone</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Credit Limit</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {dealers.map((dealer) => (
                                <TableRow key={dealer._id}>
                                    <TableCell>{dealer.dealerName}</TableCell>
                                    <TableCell>{dealer.firmName}</TableCell>
                                    <TableCell>{dealer.contactPerson}</TableCell>
                                    <TableCell>{dealer.phone}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={dealer.dealerType}
                                            color={getTypeColor(dealer.dealerType)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={dealer.status}
                                            color={getStatusColor(dealer.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>₹{dealer.creditLimit?.toLocaleString() || 0}</TableCell>
                                    <TableCell>
                                        <Button
                                            size="small"
                                            onClick={() => handleEdit(dealer)}
                                            startIcon={<EditIcon />}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="small"
                                            color="secondary"
                                            onClick={() => handleDelete(dealer._id)}
                                            startIcon={<DeleteIcon />}
                                        >
                                            Delete
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                <DialogTitle>{editMode ? 'Edit Dealer' : 'Add New Dealer'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Dealer Code"
                                value={currentDealer.dealerCode}
                                onChange={(e) => setCurrentDealer({...currentDealer, dealerCode: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Company Name"
                                value={currentDealer.companyName}
                                onChange={(e) => setCurrentDealer({...currentDealer, companyName: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Contact Person"
                                value={currentDealer.contactPerson}
                                onChange={(e) => setCurrentDealer({...currentDealer, contactPerson: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Email"
                                type="email"
                                value={currentDealer.email}
                                onChange={(e) => setCurrentDealer({...currentDealer, email: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Phone"
                                value={currentDealer.phone}
                                onChange={(e) => setCurrentDealer({...currentDealer, phone: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Dealer Type</InputLabel>
                                <Select
                                    value={currentDealer.dealerType}
                                    onChange={(e) => setCurrentDealer({...currentDealer, dealerType: e.target.value})}
                                >
                                    <MenuItem value="Supplier">Supplier</MenuItem>
                                    <MenuItem value="Distributor">Distributor</MenuItem>
                                    <MenuItem value="Manufacturer">Manufacturer</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Address"
                                multiline
                                rows={2}
                                value={currentDealer.address}
                                onChange={(e) => setCurrentDealer({...currentDealer, address: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <TextField
                                fullWidth
                                label="City"
                                value={currentDealer.city}
                                onChange={(e) => setCurrentDealer({...currentDealer, city: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <TextField
                                fullWidth
                                label="State"
                                value={currentDealer.state}
                                onChange={(e) => setCurrentDealer({...currentDealer, state: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                            <TextField
                                fullWidth
                                label="Pincode"
                                value={currentDealer.pincode}
                                onChange={(e) => setCurrentDealer({...currentDealer, pincode: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="GST Number"
                                value={currentDealer.gstNumber}
                                onChange={(e) => setCurrentDealer({...currentDealer, gstNumber: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="PAN Number"
                                value={currentDealer.panNumber}
                                onChange={(e) => setCurrentDealer({...currentDealer, panNumber: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={currentDealer.status}
                                    onChange={(e) => setCurrentDealer({...currentDealer, status: e.target.value})}
                                >
                                    <MenuItem value="Active">Active</MenuItem>
                                    <MenuItem value="Inactive">Inactive</MenuItem>
                                    <MenuItem value="Blocked">Blocked</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Credit Limit"
                                type="number"
                                value={currentDealer.creditLimit}
                                onChange={(e) => setCurrentDealer({...currentDealer, creditLimit: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Payment Terms"
                                value={currentDealer.paymentTerms}
                                onChange={(e) => setCurrentDealer({...currentDealer, paymentTerms: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Notes"
                                multiline
                                rows={2}
                                value={currentDealer.notes}
                                onChange={(e) => setCurrentDealer({...currentDealer, notes: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Cancel</Button>
                    <Button onClick={handleSubmit} color="primary" variant="contained">
                        {editMode ? 'Update' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    )
}

export default Dealers
