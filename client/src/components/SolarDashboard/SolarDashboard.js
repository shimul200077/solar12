import React, { useState, useEffect } from 'react'
import { 
    Container, 
    Grid, 
    Paper, 
    Typography, 
    Card,
    CardContent,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip,
    Button,
    LinearProgress,
    Box
} from '@material-ui/core'
import { 
    TrendingUp as TrendingUpIcon,
    Assignment as ProjectIcon,
    People as CustomerIcon,
    AttachMoney as RevenueIcon,
    Build as InstallIcon,
    CheckCircle as CompleteIcon,
    Schedule as PendingIcon,
    Visibility as VisibilityIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Description as DocumentIcon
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
    statsCard: {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        textAlign: 'center'
    },
    revenueCard: {
        background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        color: 'white'
    },
    projectCard: {
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white'
    },
    customerCard: {
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        color: 'white'
    },
    installCard: {
        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        color: 'white'
    }
}))

const SolarDashboard = () => {
    const classes = useStyles()
    const [documents, setDocuments] = useState([])
    
    useEffect(() => {
        // Load documents from localStorage
        const savedDocs = localStorage.getItem('scannedDocuments')
        if (savedDocs) {
            try {
                setDocuments(JSON.parse(savedDocs))
            } catch (error) {
                console.error('Error loading documents:', error)
            }
        }
    }, [])

    const handleViewDocument = (document) => {
        // Clear any existing pre-fill data first
        localStorage.removeItem('quotationPreFill')
        
        // Store the selected document data for quotation form with unique identifier
        const preFillData = {
            clientName: document.clientName || '',
            clientEmail: document.email || '',
            clientPhone: document.phone || '',
            address: document.address || '',
            quotationNo: document.quotationNo || `SQ-2025-${String(Math.floor(Date.now() / 1000) % 10000).padStart(4, '0')}`,
            date: document.date || '',
            systemCapacity: document.systemCapacity || '',
            equipment: document.equipment || [],
            totalAmount: document.totalAmount || 0,
            gstRate: document.gstRate || '',
            vendorName: document.vendorName || '',
            items: document.items || [],
            notes: document.description || '',
            solarRequirements: document.solarRequirements || [],
            scanId: document.scanId || `VIEW_${Date.now()}`,
            timestamp: Date.now()
        }
        
        localStorage.setItem('quotationPreFill', JSON.stringify(preFillData))
        
        // Navigate to housing quotation page
        window.location.href = '/solar-quotation-housing'
    }

    const handleEditDocument = (document) => {
        // Clear any existing pre-fill data first
        localStorage.removeItem('quotationPreFill')
        
        // Store the selected document data for quotation form with unique identifier
        const preFillData = {
            clientName: document.clientName || '',
            clientEmail: document.email || '',
            clientPhone: document.phone || '',
            address: document.address || '',
            quotationNo: document.quotationNo || `SQ-2025-${String(Math.floor(Date.now() / 1000) % 10000).padStart(4, '0')}`,
            date: document.date || '',
            systemCapacity: document.systemCapacity || '',
            equipment: document.equipment || [],
            totalAmount: document.totalAmount || 0,
            gstRate: document.gstRate || '',
            vendorName: document.vendorName || '',
            items: document.items || [],
            notes: document.description || '',
            solarRequirements: document.solarRequirements || [],
            scanId: document.scanId || `EDIT_${Date.now()}`,
            timestamp: Date.now()
        }
        
        localStorage.setItem('quotationPreFill', JSON.stringify(preFillData))
        
        // Navigate to housing quotation
        window.location.href = '/solar-quotation-housing'
    }

    const handleDeleteDocument = (index) => {
        const updatedDocs = documents.filter((_, i) => i !== index)
        setDocuments(updatedDocs)
        localStorage.setItem('scannedDocuments', JSON.stringify(updatedDocs))
    }
    
    // Calculate dynamic stats from documents
    const calculateStats = () => {
        const totalRevenue = documents.reduce((sum, doc) => sum + (doc.totalAmount || 0), 0)
        const totalProjects = documents.length
        const activeCustomers = new Set(documents.map(doc => doc.clientName).filter(name => name)).size
        const completedInstalls = documents.filter(doc => doc.systemCapacity).length
        
        return {
            totalRevenue,
            totalProjects,
            activeCustomers,
            completedInstalls
        }
    }

    // Convert documents to recent projects
    const generateRecentProjects = () => {
        return documents.map((doc, index) => {
            // Check if quotation/invoice was generated (stored in localStorage or other indicator)
            const quotationGenerated = localStorage.getItem(`quotation_${doc.quotationNo}`) || 
                                     localStorage.getItem(`invoice_${doc.quotationNo}`) ||
                                     doc.invoiceGenerated || 
                                     doc.quotationGenerated
            
            const status = quotationGenerated ? 'Completed' : 'In Progress'
            
            return {
                id: doc.quotationNo || `DOC${String(index + 1).padStart(3, '0')}`,
                customer: doc.clientName || 'Unknown Client',
                capacity: doc.systemCapacity || 'N/A',
                status: status,
                value: doc.totalAmount || 0,
                startDate: doc.date || new Date().toISOString().split('T')[0],
                expectedCompletion: doc.date || new Date().toISOString().split('T')[0],
                phone: doc.phone,
                vendorName: doc.vendorName
            }
        }).slice(0, 5) // Show only recent 5 projects
    }

    const dashboardData = {
        stats: calculateStats(),
        recentProjects: generateRecentProjects(),
        monthlyTargets: {
            projects: { target: 15, achieved: documents.length },
            revenue: { target: 1000000, achieved: calculateStats().totalRevenue },
            installations: { target: 12, achieved: calculateStats().completedInstalls }
        }
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'primary'
            case 'In Progress': return 'secondary'
            default: return 'default'
        }
    }

    const getStatusIcon = (status) => {
        switch (status) {
            case 'Completed': return <CompleteIcon />
            case 'In Progress': return <PendingIcon />
            default: return <PendingIcon />
        }
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="lg">
                {/* Header */}
                <Paper className={classes.header}>
                    <Typography variant="h4" style={{ fontWeight: 'bold', marginBottom: 8 }}>
                        Solar Business Dashboard
                    </Typography>
                    <Typography variant="subtitle1">
                        Track your solar installation projects and business performance
                    </Typography>
                </Paper>

                {/* Stats Cards */}
                <Grid container spacing={3} style={{ marginBottom: 24 }}>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card className={`${classes.statsCard} ${classes.revenueCard}`}>
                            <CardContent>
                                <RevenueIcon style={{ fontSize: 48, marginBottom: 16 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    ₹{(dashboardData.stats.totalRevenue / 100000).toFixed(1)}L
                                </Typography>
                                <Typography variant="body1">Total Revenue</Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card className={`${classes.statsCard} ${classes.projectCard}`}>
                            <CardContent>
                                <ProjectIcon style={{ fontSize: 48, marginBottom: 16 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    {dashboardData.stats.totalProjects}
                                </Typography>
                                <Typography variant="body1">Total Projects</Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card className={`${classes.statsCard} ${classes.customerCard}`}>
                            <CardContent>
                                <CustomerIcon style={{ fontSize: 48, marginBottom: 16 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    {dashboardData.stats.activeCustomers}
                                </Typography>
                                <Typography variant="body1">Active Customers</Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <Card className={`${classes.statsCard} ${classes.installCard}`}>
                            <CardContent>
                                <InstallIcon style={{ fontSize: 48, marginBottom: 16 }} />
                                <Typography variant="h4" style={{ fontWeight: 'bold' }}>
                                    {dashboardData.stats.completedInstalls}
                                </Typography>
                                <Typography variant="body1">Completed Installs</Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>

                <Grid container spacing={3}>
                    {/* Uploaded Documents */}
                    <Grid item xs={12}>
                        <Paper style={{ padding: 16, marginBottom: 24, maxWidth: '100%', overflow: 'hidden' }}>
                            <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                                <DocumentIcon style={{ marginRight: 8, verticalAlign: 'middle' }} />
                                Uploaded Documents ({documents.length})
                            </Typography>
                            {documents.length === 0 ? (
                                <Typography variant="body2" color="textSecondary" style={{ textAlign: 'center', padding: 40 }}>
                                    No documents uploaded yet. Use the document upload feature to scan or upload quotation documents.
                                </Typography>
                            ) : (
                                <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
                                    <Table size="small" style={{ minWidth: 700 }}>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell style={{ minWidth: 50 }}><strong>Sr.</strong></TableCell>
                                                <TableCell style={{ minWidth: 150 }}><strong>Client Name</strong></TableCell>
                                                <TableCell style={{ minWidth: 120 }}><strong>Dealer</strong></TableCell>
                                                <TableCell style={{ minWidth: 100 }}><strong>Quote No.</strong></TableCell>
                                                <TableCell style={{ minWidth: 80 }}><strong>Date</strong></TableCell>
                                                <TableCell style={{ minWidth: 100 }}><strong>Capacity</strong></TableCell>
                                                <TableCell style={{ minWidth: 100 }}><strong>Amount</strong></TableCell>
                                                <TableCell style={{ minWidth: 200 }}><strong>Actions</strong></TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {documents.map((doc, index) => (
                                                <TableRow key={index}>
                                                    <TableCell>{index + 1}</TableCell>
                                                    <TableCell>
                                                        <div style={{ maxWidth: 150, overflow: 'hidden' }}>
                                                            <div style={{ fontSize: '0.9em', fontWeight: 500 }}>
                                                                {doc.clientName || 'N/A'}
                                                            </div>
                                                            {doc.phone && (
                                                                <div style={{ fontSize: '0.75em', color: '#666' }}>
                                                                    {doc.phone}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell style={{ fontSize: '0.85em' }}>
                                                        {(doc.vendorName || 'Adroit Solar').substring(0, 15)}...
                                                    </TableCell>
                                                    <TableCell style={{ fontSize: '0.85em' }}>
                                                        {doc.quotationNo || 'N/A'}
                                                    </TableCell>
                                                    <TableCell style={{ fontSize: '0.85em' }}>
                                                        {doc.date ? doc.date.substring(0, 10) : 'N/A'}
                                                    </TableCell>
                                                    <TableCell style={{ fontSize: '0.85em' }}>
                                                        {doc.systemCapacity || 'N/A'}
                                                    </TableCell>
                                                    <TableCell style={{ fontSize: '0.85em' }}>
                                                        {doc.totalAmount ? `₹${(doc.totalAmount/1000).toFixed(0)}K` : 'N/A'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                onClick={() => handleViewDocument(doc)}
                                                                style={{ minWidth: 50, padding: '2px 8px', fontSize: '0.7em' }}
                                                            >
                                                                View
                                                            </Button>
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                color="primary"
                                                                onClick={() => handleEditDocument(doc)}
                                                                style={{ minWidth: 50, padding: '2px 8px', fontSize: '0.7em' }}
                                                            >
                                                                Edit
                                                            </Button>
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                color="secondary"
                                                                onClick={() => handleDeleteDocument(index)}
                                                                style={{ minWidth: 50, padding: '2px 8px', fontSize: '0.7em' }}
                                                            >
                                                                Del
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </Paper>
                    </Grid>

                    {/* Recent Projects */}
                    <Grid item xs={12} lg={8}>
                        <Paper style={{ padding: 24 }}>
                            <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                                Recent Projects
                            </Typography>
                            <TableContainer>
                                <Table>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell><strong>Project ID</strong></TableCell>
                                            <TableCell><strong>Customer</strong></TableCell>
                                            <TableCell><strong>Capacity</strong></TableCell>
                                            <TableCell><strong>Value</strong></TableCell>
                                            <TableCell><strong>Status</strong></TableCell>
                                            <TableCell><strong>Expected Completion</strong></TableCell>
                                            <TableCell><strong>Action</strong></TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {dashboardData.recentProjects.map((project) => (
                                            <TableRow key={project.id}>
                                                <TableCell>{project.id}</TableCell>
                                                <TableCell>{project.customer}</TableCell>
                                                <TableCell>{project.capacity}</TableCell>
                                                <TableCell>₹{project.value.toLocaleString()}</TableCell>
                                                <TableCell>
                                                    <Chip
                                                        icon={getStatusIcon(project.status)}
                                                        label={project.status}
                                                        color={getStatusColor(project.status)}
                                                        size="small"
                                                    />
                                                </TableCell>
                                                <TableCell>{project.expectedCompletion}</TableCell>
                                                <TableCell>
                                                    <Button 
                                                        size="small" 
                                                        variant="outlined"
                                                        onClick={() => {
                                                            // Find the corresponding document for this project
                                                            const doc = documents.find(d => 
                                                                (d.quotationNo && d.quotationNo === project.id) || 
                                                                d.clientName === project.customer
                                                            )
                                                            if (doc) {
                                                                handleViewDocument(doc)
                                                            }
                                                        }}
                                                    >
                                                        View
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </Grid>

                    {/* Monthly Targets */}
                    <Grid item xs={12} lg={4}>
                        <Paper style={{ padding: 24, height: 'fit-content' }}>
                            <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                                Monthly Targets
                            </Typography>
                            
                            {/* Projects Target */}
                            <Box mb={3}>
                                <Typography variant="body2" color="textSecondary">
                                    Projects: {dashboardData.monthlyTargets.projects.achieved} / {dashboardData.monthlyTargets.projects.target}
                                </Typography>
                                <LinearProgress
                                    variant="determinate"
                                    value={(dashboardData.monthlyTargets.projects.achieved / dashboardData.monthlyTargets.projects.target) * 100}
                                    style={{ marginTop: 8, height: 8, borderRadius: 4 }}
                                />
                                <Typography variant="caption" color="textSecondary">
                                    {Math.round((dashboardData.monthlyTargets.projects.achieved / dashboardData.monthlyTargets.projects.target) * 100)}% Complete
                                </Typography>
                            </Box>

                            {/* Revenue Target */}
                            <Box mb={3}>
                                <Typography variant="body2" color="textSecondary">
                                    Revenue: ₹{(dashboardData.monthlyTargets.revenue.achieved / 100000).toFixed(1)}L / ₹{(dashboardData.monthlyTargets.revenue.target / 100000).toFixed(1)}L
                                </Typography>
                                <LinearProgress
                                    variant="determinate"
                                    value={(dashboardData.monthlyTargets.revenue.achieved / dashboardData.monthlyTargets.revenue.target) * 100}
                                    style={{ marginTop: 8, height: 8, borderRadius: 4 }}
                                    color="secondary"
                                />
                                <Typography variant="caption" color="textSecondary">
                                    {Math.round((dashboardData.monthlyTargets.revenue.achieved / dashboardData.monthlyTargets.revenue.target) * 100)}% Complete
                                </Typography>
                            </Box>

                            {/* Installations Target */}
                            <Box mb={3}>
                                <Typography variant="body2" color="textSecondary">
                                    Installations: {dashboardData.monthlyTargets.installations.achieved} / {dashboardData.monthlyTargets.installations.target}
                                </Typography>
                                <LinearProgress
                                    variant="determinate"
                                    value={(dashboardData.monthlyTargets.installations.achieved / dashboardData.monthlyTargets.installations.target) * 100}
                                    style={{ marginTop: 8, height: 8, borderRadius: 4 }}
                                />
                                <Typography variant="caption" color="textSecondary">
                                    {Math.round((dashboardData.monthlyTargets.installations.achieved / dashboardData.monthlyTargets.installations.target) * 100)}% Complete
                                </Typography>
                            </Box>
                        </Paper>

                        {/* Quick Actions */}
                        <Paper style={{ padding: 24, marginTop: 16 }}>
                            <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                                Quick Actions
                            </Typography>
                            <Grid container spacing={2}>
                                <Grid item xs={12}>
                                    <Button
                                        fullWidth
                                        variant="contained"
                                        color="primary"
                                        style={{ marginBottom: 8 }}
                                    >
                                        New Solar Project
                                    </Button>
                                </Grid>
                                <Grid item xs={12}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        style={{ marginBottom: 8 }}
                                        onClick={() => {
                                            window.location.href = '/solar-quotation-housing'
                                        }}
                                    >
                                        Generate Quotation
                                    </Button>
                                </Grid>
                                <Grid item xs={12}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        style={{ marginBottom: 8 }}
                                    >
                                        Manage Dealers
                                    </Button>
                                </Grid>
                                <Grid item xs={12}>
                                    <Button
                                        fullWidth
                                        variant="outlined"
                                    >
                                        View Reports
                                    </Button>
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>
                </Grid>
            </Container>
        </div>
    )
}

export default SolarDashboard