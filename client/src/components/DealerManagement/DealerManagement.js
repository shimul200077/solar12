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
    Box
} from '@material-ui/core'
import { 
    Add as AddIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Phone as PhoneIcon,
    Email as EmailIcon,
    Business as BusinessIcon,
    Star as StarIcon
} from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh'
    },
    header: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: theme.spacing(3),
        borderRadius: theme.spacing(1),
        marginBottom: theme.spacing(3)
    },
    dealerCard: {
        marginBottom: theme.spacing(2),
        '&:hover': {
            boxShadow: theme.shadows[4]
        }
    },
    ratingChip: {
        backgroundColor: '#4caf50',
        color: 'white'
    }
}))

const DealerManagement = () => {
    const classes = useStyles()
    const [open, setOpen] = useState(false)
    const [editingDealer, setEditingDealer] = useState(null)
    
    const [dealerForm, setDealerForm] = useState({
        name: '',
        company: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        gst: '',
        category: '',
        rating: 0,
        creditLimit: 0,
        paymentTerms: ''
    })

    const [dealers, setDealers] = useState([])

    const categories = ['Solar Panels', 'Inverters', 'Mounting Structures', 'Cables & Accessories', 'Batteries', 'Monitoring Systems']

    const handleSubmit = () => {
        if (editingDealer) {
            setDealers(dealers.map(dealer => 
                dealer.id === editingDealer.id 
                    ? { ...dealerForm, id: editingDealer.id, totalOrders: editingDealer.totalOrders, totalValue: editingDealer.totalValue }
                    : dealer
            ))
        } else {
            setDealers([...dealers, { 
                ...dealerForm, 
                id: Date.now(), 
                totalOrders: 0, 
                totalValue: 0 
            }])
        }
        handleClose()
    }

    const handleEdit = (dealer) => {
        setEditingDealer(dealer)
        setDealerForm(dealer)
        setOpen(true)
    }

    const handleDelete = (id) => {
        setDealers(dealers.filter(dealer => dealer.id !== id))
    }

    const handleClose = () => {
        setOpen(false)
        setEditingDealer(null)
        setDealerForm({
            name: '',
            company: '',
            email: '',
            phone: '',
            address: '',
            city: '',
            state: '',
            gst: '',
            category: '',
            rating: 0,
            creditLimit: 0,
            paymentTerms: ''
        })
    }

    const getRatingColor = (rating) => {
        if (rating >= 4.5) return '#4caf50'
        if (rating >= 4.0) return '#ff9800'
        if (rating >= 3.5) return '#ff5722'
        return '#f44336'
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="xl">
                {/* Header */}
                <Paper className={classes.header}>
                    <Grid container justifyContent="space-between" alignItems="center">
                        <Grid item>
                            <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                Dealer Management
                            </Typography>
                            <Typography variant="subtitle1">
                                Manage your solar equipment suppliers and vendors
                            </Typography>
                        </Grid>
                        <Grid item>
                            <Button
                                variant="contained"
                                color="secondary"
                                startIcon={<AddIcon />}
                                onClick={() => setOpen(true)}
                                style={{ backgroundColor: 'white', color: '#667eea' }}
                            >
                                Add New Dealer
                            </Button>
                        </Grid>
                    </Grid>
                </Paper>

                {/* Dealer Stats */}
                <Grid container spacing={3} style={{ marginBottom: 24 }}>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <BusinessIcon style={{ fontSize: 40, color: '#667eea', marginBottom: 8 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    {dealers.length}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Total Dealers
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <StarIcon style={{ fontSize: 40, color: '#4caf50', marginBottom: 8 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    {(dealers.reduce((sum, d) => sum + d.rating, 0) / dealers.length).toFixed(1)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Avg Rating
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <Typography variant="h4" style={{ fontWeight: 'bold', color: '#ff9800' }}>
                                    {dealers.reduce((sum, d) => sum + d.totalOrders, 0)}
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Total Orders
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card>
                            <CardContent style={{ textAlign: 'center' }}>
                                <Typography variant="h4" style={{ fontWeight: 'bold', color: '#f44336' }}>
                                    ₹{(dealers.reduce((sum, d) => sum + d.totalValue, 0) / 100000).toFixed(1)}L
                                </Typography>
                                <Typography variant="body2" color="textSecondary">
                                    Total Value
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                {/* Dealers Table */}
                <Paper style={{ padding: 24 }}>
                    <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                        Dealer Directory
                    </Typography>
                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell><strong>Dealer Name</strong></TableCell>
                                    <TableCell><strong>Company</strong></TableCell>
                                    <TableCell><strong>Category</strong></TableCell>
                                    <TableCell><strong>Contact</strong></TableCell>
                                    <TableCell><strong>Location</strong></TableCell>
                                    <TableCell><strong>Rating</strong></TableCell>
                                    <TableCell><strong>Credit Limit</strong></TableCell>
                                    <TableCell><strong>Orders</strong></TableCell>
                                    <TableCell><strong>Actions</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {dealers.map((dealer) => (
                                    <TableRow key={dealer.id}>
                                        <TableCell>
                                            <Typography variant="body2" style={{ fontWeight: 'bold' }}>
                                                {dealer.name}
                                            </Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                GST: {dealer.gst}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>{dealer.company}</TableCell>
                                        <TableCell>
                                            <Chip 
                                                label={dealer.category} 
                                                size="small" 
                                                color="primary"
                                                variant="outlined"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Box display="flex" flexDirection="column" gap={0.5}>
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <PhoneIcon style={{ fontSize: 14 }} />
                                                    <Typography variant="caption">{dealer.phone}</Typography>
                                                </Box>
                                                <Box display="flex" alignItems="center" gap={0.5}>
                                                    <EmailIcon style={{ fontSize: 14 }} />
                                                    <Typography variant="caption">{dealer.email}</Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2">{dealer.city}</Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                {dealer.state}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                icon={<StarIcon />}
                                                label={dealer.rating}
                                                size="small"
                                                style={{ 
                                                    backgroundColor: getRatingColor(dealer.rating),
                                                    color: 'white'
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>₹{dealer.creditLimit.toLocaleString()}</TableCell>
                                        <TableCell>
                                            <Typography variant="body2">{dealer.totalOrders}</Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                ₹{(dealer.totalValue / 1000).toFixed(0)}K
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <IconButton 
                                                size="small" 
                                                onClick={() => handleEdit(dealer)}
                                                color="primary"
                                            >
                                                <EditIcon />
                                            </IconButton>
                                            <IconButton 
                                                size="small" 
                                                onClick={() => handleDelete(dealer.id)}
                                                color="secondary"
                                            >
                                                <DeleteIcon />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>

                {/* Add/Edit Dealer Dialog */}
                <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                    <DialogTitle>
                        {editingDealer ? 'Edit Dealer' : 'Add New Dealer'}
                    </DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Dealer Name"
                                    value={dealerForm.name}
                                    onChange={(e) => setDealerForm({...dealerForm, name: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Company Name"
                                    value={dealerForm.company}
                                    onChange={(e) => setDealerForm({...dealerForm, company: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Email"
                                    value={dealerForm.email}
                                    onChange={(e) => setDealerForm({...dealerForm, email: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Phone"
                                    value={dealerForm.phone}
                                    onChange={(e) => setDealerForm({...dealerForm, phone: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Address"
                                    multiline
                                    rows={2}
                                    value={dealerForm.address}
                                    onChange={(e) => setDealerForm({...dealerForm, address: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="City"
                                    value={dealerForm.city}
                                    onChange={(e) => setDealerForm({...dealerForm, city: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="State"
                                    value={dealerForm.state}
                                    onChange={(e) => setDealerForm({...dealerForm, state: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="GST Number"
                                    value={dealerForm.gst}
                                    onChange={(e) => setDealerForm({...dealerForm, gst: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    select
                                    label="Category"
                                    value={dealerForm.category}
                                    onChange={(e) => setDealerForm({...dealerForm, category: e.target.value})}
                                    SelectProps={{ native: true }}
                                >
                                    <option value=""></option>
                                    {categories.map((cat) => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </TextField>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Rating (1-5)"
                                    type="number"
                                    inputProps={{ min: 1, max: 5, step: 0.1 }}
                                    value={dealerForm.rating}
                                    onChange={(e) => setDealerForm({...dealerForm, rating: Number(e.target.value)})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Credit Limit (₹)"
                                    type="number"
                                    value={dealerForm.creditLimit}
                                    onChange={(e) => setDealerForm({...dealerForm, creditLimit: Number(e.target.value)})}
                                />
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <TextField
                                    fullWidth
                                    label="Payment Terms"
                                    value={dealerForm.paymentTerms}
                                    onChange={(e) => setDealerForm({...dealerForm, paymentTerms: e.target.value})}
                                    placeholder="e.g., 30 days"
                                />
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button onClick={handleSubmit} variant="contained" color="primary">
                            {editingDealer ? 'Update' : 'Add'} Dealer
                        </Button>
                    </DialogActions>
                </Dialog>
            </Container>
        </div>
    )
}

export default DealerManagement
