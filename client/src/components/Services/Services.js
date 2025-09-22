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
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@material-ui/icons'

const Services = () => {
    const [services, setServices] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentService, setCurrentService] = useState({
        serviceNumber: '',
        customer: { name: '', email: '', phone: '' },
        serviceType: 'Maintenance',
        description: '',
        scheduledDate: '',
        status: 'Scheduled',
        technician: '',
        priority: 'Medium',
        cost: 0,
        notes: ''
    })

    useEffect(() => {
        fetchServices()
    }, [])

    const fetchServices = async () => {
        try {
            const response = await fetch('/api/services')
            if (response.ok) {
                const data = await response.json()
                setServices(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching services:', error)
        }
    }

    const handleSubmit = async () => {
        try {
            if (!currentService.serviceNumber || !currentService.customer?.name) {
                alert('Please fill in all required fields: Service Number and Customer Name')
                return
            }

            const serviceData = {
                ...currentService,
                cost: parseFloat(currentService.cost) || 0
            }
            
            const url = editMode ? `/api/services/${currentService._id}` : '/api/services'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(serviceData)
            })

            if (response.ok) {
                alert('Service saved successfully!')
                fetchServices()
                handleClose()
            } else {
                const errorData = await response.json()
                alert(`Error: ${errorData.message || 'Failed to save service'}`)
            }
        } catch (error) {
            console.error('Error saving service:', error)
            alert(`Network error: ${error.message}`)
        }
    }

    const handleEdit = (service) => {
        setCurrentService(service)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this service?')) {
            try {
                const response = await fetch(`/api/services/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchServices()
                }
            } catch (error) {
                console.error('Error deleting service:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentService({
            serviceNumber: '',
            customer: { name: '', email: '', phone: '' },
            serviceType: 'Maintenance',
            description: '',
            scheduledDate: '',
            status: 'Scheduled',
            technician: '',
            priority: 'Medium',
            cost: 0,
            notes: ''
        })
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'primary'
            case 'In Progress': return 'secondary'
            case 'Scheduled': return 'default'
            case 'Cancelled': return 'secondary'
            default: return 'default'
        }
    }

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'High': return 'secondary'
            case 'Medium': return 'primary'
            case 'Low': return 'default'
            default: return 'default'
        }
    }

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Services & AMC
                </Typography>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    onClick={() => setOpen(true)}
                >
                    Add Service
                </Button>
            </Box>

            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Services
                            </Typography>
                            <Typography variant="h5">
                                {services.length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Scheduled
                            </Typography>
                            <Typography variant="h5">
                                {services.filter(s => s.status === 'Scheduled').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                In Progress
                            </Typography>
                            <Typography variant="h5">
                                {services.filter(s => s.status === 'In Progress').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Completed
                            </Typography>
                            <Typography variant="h5">
                                {services.filter(s => s.status === 'Completed').length}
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
                                <TableCell>Service #</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Type</TableCell>
                                <TableCell>Scheduled Date</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Priority</TableCell>
                                <TableCell>Technician</TableCell>
                                <TableCell>Cost</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {services.map((service) => (
                                <TableRow key={service._id}>
                                    <TableCell>{service.serviceNumber}</TableCell>
                                    <TableCell>{service.customer?.name}</TableCell>
                                    <TableCell>{service.serviceType}</TableCell>
                                    <TableCell>
                                        {service.scheduledDate ? new Date(service.scheduledDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={service.status}
                                            color={getStatusColor(service.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={service.priority}
                                            color={getPriorityColor(service.priority)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>{service.technician || '-'}</TableCell>
                                    <TableCell>₹{service.cost?.toLocaleString() || 0}</TableCell>
                                    <TableCell>
                                        <Button
                                            size="small"
                                            onClick={() => handleEdit(service)}
                                            startIcon={<EditIcon />}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="small"
                                            color="secondary"
                                            onClick={() => handleDelete(service._id)}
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
                <DialogTitle>{editMode ? 'Edit Service' : 'Add New Service'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Service Number"
                                value={currentService.serviceNumber}
                                onChange={(e) => setCurrentService({...currentService, serviceNumber: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Service Type</InputLabel>
                                <Select
                                    value={currentService.serviceType}
                                    onChange={(e) => setCurrentService({...currentService, serviceType: e.target.value})}
                                >
                                    <MenuItem value="Maintenance">Maintenance</MenuItem>
                                    <MenuItem value="Repair">Repair</MenuItem>
                                    <MenuItem value="Installation">Installation</MenuItem>
                                    <MenuItem value="AMC">AMC</MenuItem>
                                    <MenuItem value="Inspection">Inspection</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Customer Name"
                                value={currentService.customer?.name || ''}
                                onChange={(e) => setCurrentService({
                                    ...currentService, 
                                    customer: {...currentService.customer, name: e.target.value}
                                })}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Customer Email"
                                value={currentService.customer?.email || ''}
                                onChange={(e) => setCurrentService({
                                    ...currentService, 
                                    customer: {...currentService.customer, email: e.target.value}
                                })}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Scheduled Date"
                                type="date"
                                value={currentService.scheduledDate}
                                onChange={(e) => setCurrentService({...currentService, scheduledDate: e.target.value})}
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={currentService.status}
                                    onChange={(e) => setCurrentService({...currentService, status: e.target.value})}
                                >
                                    <MenuItem value="Scheduled">Scheduled</MenuItem>
                                    <MenuItem value="In Progress">In Progress</MenuItem>
                                    <MenuItem value="Completed">Completed</MenuItem>
                                    <MenuItem value="Cancelled">Cancelled</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Technician"
                                value={currentService.technician}
                                onChange={(e) => setCurrentService({...currentService, technician: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Priority</InputLabel>
                                <Select
                                    value={currentService.priority}
                                    onChange={(e) => setCurrentService({...currentService, priority: e.target.value})}
                                >
                                    <MenuItem value="Low">Low</MenuItem>
                                    <MenuItem value="Medium">Medium</MenuItem>
                                    <MenuItem value="High">High</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Cost"
                                type="number"
                                value={currentService.cost}
                                onChange={(e) => setCurrentService({...currentService, cost: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Description"
                                multiline
                                rows={3}
                                value={currentService.description}
                                onChange={(e) => setCurrentService({...currentService, description: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Notes"
                                multiline
                                rows={2}
                                value={currentService.notes}
                                onChange={(e) => setCurrentService({...currentService, notes: e.target.value})}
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

export default Services
