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
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Visibility as ViewIcon } from '@material-ui/icons'

const SiteSurveys = () => {
    const [surveys, setSurveys] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentSurvey, setCurrentSurvey] = useState({
        surveyNumber: '',
        customer: { name: '', email: '', phone: '', address: '' },
        siteAddress: '',
        surveyDate: '',
        surveyorName: '',
        status: 'Scheduled',
        siteType: 'Residential',
        roofType: '',
        roofArea: 0,
        shadingIssues: '',
        electricalDetails: '',
        recommendations: '',
        estimatedCapacity: 0,
        estimatedCost: 0,
        notes: ''
    })

    useEffect(() => {
        fetchSurveys()
    }, [])

    const fetchSurveys = async () => {
        try {
            const response = await fetch('/api/site-surveys')
            if (response.ok) {
                const data = await response.json()
                setSurveys(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching surveys:', error)
        }
    }

    const handleSubmit = async () => {
        try {
            if (!currentSurvey.surveyNumber || !currentSurvey.customer?.name) {
                alert('Please fill in all required fields: Survey Number and Customer Name')
                return
            }

            const surveyData = {
                ...currentSurvey,
                roofArea: parseFloat(currentSurvey.roofArea) || 0,
                estimatedCapacity: parseFloat(currentSurvey.estimatedCapacity) || 0,
                estimatedCost: parseFloat(currentSurvey.estimatedCost) || 0
            }
            
            const url = editMode ? `/api/site-surveys/${currentSurvey._id}` : '/api/site-surveys'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(surveyData)
            })

            if (response.ok) {
                alert('Site survey saved successfully!')
                fetchSurveys()
                handleClose()
            } else {
                const errorData = await response.json()
                alert(`Error: ${errorData.message || 'Failed to save survey'}`)
            }
        } catch (error) {
            console.error('Error saving survey:', error)
            alert(`Network error: ${error.message}`)
        }
    }

    const handleEdit = (survey) => {
        setCurrentSurvey(survey)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this survey?')) {
            try {
                const response = await fetch(`/api/site-surveys/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchSurveys()
                }
            } catch (error) {
                console.error('Error deleting survey:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentSurvey({
            surveyNumber: '',
            customer: { name: '', email: '', phone: '', address: '' },
            siteAddress: '',
            surveyDate: '',
            surveyorName: '',
            status: 'Scheduled',
            siteType: 'Residential',
            roofType: '',
            roofArea: 0,
            shadingIssues: '',
            electricalDetails: '',
            recommendations: '',
            estimatedCapacity: 0,
            estimatedCost: 0,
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

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Site Surveys
                </Typography>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    onClick={() => setOpen(true)}
                >
                    Add Survey
                </Button>
            </Box>

            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Surveys
                            </Typography>
                            <Typography variant="h5">
                                {surveys.length}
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
                                {surveys.filter(s => s.status === 'Scheduled').length}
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
                                {surveys.filter(s => s.status === 'Completed').length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Avg. Capacity
                            </Typography>
                            <Typography variant="h5">
                                {surveys.length > 0 
                                    ? (surveys.reduce((sum, s) => sum + (s.estimatedCapacity || 0), 0) / surveys.length).toFixed(1)
                                    : 0
                                } kW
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
                                <TableCell>Survey #</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Site Type</TableCell>
                                <TableCell>Survey Date</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Surveyor</TableCell>
                                <TableCell>Capacity (kW)</TableCell>
                                <TableCell>Est. Cost</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {surveys.map((survey) => (
                                <TableRow key={survey._id}>
                                    <TableCell>{survey.surveyNumber}</TableCell>
                                    <TableCell>{survey.customer?.name}</TableCell>
                                    <TableCell>{survey.siteType}</TableCell>
                                    <TableCell>
                                        {survey.surveyDate ? new Date(survey.surveyDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={survey.status}
                                            color={getStatusColor(survey.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>{survey.surveyorName || '-'}</TableCell>
                                    <TableCell>{survey.estimatedCapacity || 0}</TableCell>
                                    <TableCell>₹{survey.estimatedCost?.toLocaleString() || 0}</TableCell>
                                    <TableCell>
                                        <Button
                                            size="small"
                                            onClick={() => handleEdit(survey)}
                                            startIcon={<EditIcon />}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="small"
                                            color="secondary"
                                            onClick={() => handleDelete(survey._id)}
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
                <DialogTitle>{editMode ? 'Edit Site Survey' : 'Add New Site Survey'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Survey Number"
                                value={currentSurvey.surveyNumber}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, surveyNumber: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Site Type</InputLabel>
                                <Select
                                    value={currentSurvey.siteType}
                                    onChange={(e) => setCurrentSurvey({...currentSurvey, siteType: e.target.value})}
                                >
                                    <MenuItem value="Residential">Residential</MenuItem>
                                    <MenuItem value="Commercial">Commercial</MenuItem>
                                    <MenuItem value="Industrial">Industrial</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Customer Name"
                                value={currentSurvey.customer?.name || ''}
                                onChange={(e) => setCurrentSurvey({
                                    ...currentSurvey, 
                                    customer: {...currentSurvey.customer, name: e.target.value}
                                })}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Customer Phone"
                                value={currentSurvey.customer?.phone || ''}
                                onChange={(e) => setCurrentSurvey({
                                    ...currentSurvey, 
                                    customer: {...currentSurvey.customer, phone: e.target.value}
                                })}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Site Address"
                                value={currentSurvey.siteAddress}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, siteAddress: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Survey Date"
                                type="date"
                                value={currentSurvey.surveyDate}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, surveyDate: e.target.value})}
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Surveyor Name"
                                value={currentSurvey.surveyorName}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, surveyorName: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={currentSurvey.status}
                                    onChange={(e) => setCurrentSurvey({...currentSurvey, status: e.target.value})}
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
                                label="Roof Type"
                                value={currentSurvey.roofType}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, roofType: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Roof Area (sq ft)"
                                type="number"
                                value={currentSurvey.roofArea}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, roofArea: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Estimated Capacity (kW)"
                                type="number"
                                value={currentSurvey.estimatedCapacity}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, estimatedCapacity: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Estimated Cost"
                                type="number"
                                value={currentSurvey.estimatedCost}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, estimatedCost: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Shading Issues"
                                multiline
                                rows={2}
                                value={currentSurvey.shadingIssues}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, shadingIssues: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Electrical Details"
                                multiline
                                rows={2}
                                value={currentSurvey.electricalDetails}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, electricalDetails: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Recommendations"
                                multiline
                                rows={3}
                                value={currentSurvey.recommendations}
                                onChange={(e) => setCurrentSurvey({...currentSurvey, recommendations: e.target.value})}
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

export default SiteSurveys
