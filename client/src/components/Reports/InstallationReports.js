import React, { useState, useEffect } from 'react'
import {
    Container,
    Paper,
    Typography,
    Button,
    Grid,
    Card,
    CardContent,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Chip
} from '@material-ui/core'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { GetApp as ExportIcon, Refresh as RefreshIcon } from '@material-ui/icons'

const InstallationReports = () => {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    })
    const [installationData, setInstallationData] = useState([])
    const [summary, setSummary] = useState({
        totalInstallations: 0,
        completedInstallations: 0,
        pendingInstallations: 0,
        totalCapacity: 0,
        averageInstallationTime: 0
    })

    useEffect(() => {
        fetchInstallationData()
    }, [dateRange])

    const fetchInstallationData = async () => {
        try {
            const response = await fetch(`/api/reports/installations?startDate=${dateRange.startDate.toISOString()}&endDate=${dateRange.endDate.toISOString()}`)
            if (response.ok) {
                const data = await response.json()
                setInstallationData(data.installations || [])
                setSummary(data.summary || {})
            }
        } catch (error) {
            console.error('Error fetching installation data:', error)
        }
    }

    const exportReport = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Installation ID,Customer,Capacity,Status,Start Date,Completion Date,Technician\n"
            + installationData.map(row => `${row.installationId},${row.customer},${row.capacity},${row.status},${row.startDate},${row.completionDate},${row.technician}`).join("\n")
        
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `installation_report_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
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

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Installation Reports
                </Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchInstallationData}
                        style={{ marginRight: '1rem' }}
                    >
                        Refresh
                    </Button>
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<ExportIcon />}
                        onClick={exportReport}
                    >
                        Export CSV
                    </Button>
                </Box>
            </Box>

            {/* Filters */}
            <Paper style={{ padding: '1rem', marginBottom: '2rem' }}>
                <Grid container spacing={3} alignItems="center">
                    <Grid item xs={12} sm={4}>
                        <TextField
                            fullWidth
                            label="Start Date"
                            type="date"
                            value={dateRange.startDate.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange({...dateRange, startDate: new Date(e.target.value)})}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                        <TextField
                            fullWidth
                            label="End Date"
                            type="date"
                            value={dateRange.endDate.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange({...dateRange, endDate: new Date(e.target.value)})}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Grid>
                </Grid>
            </Paper>

            {/* Summary Cards */}
            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Installations
                            </Typography>
                            <Typography variant="h5" color="primary">
                                {summary.totalInstallations || 0}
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
                            <Typography variant="h5" style={{ color: '#4caf50' }}>
                                {summary.completedInstallations || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Capacity
                            </Typography>
                            <Typography variant="h5">
                                {summary.totalCapacity || 0} kW
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Avg. Install Time
                            </Typography>
                            <Typography variant="h5">
                                {summary.averageInstallationTime || 0} days
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Charts */}
            <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Monthly Installation Trend
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={[
                                { month: 'Jan', installations: 12, capacity: 60 },
                                { month: 'Feb', installations: 15, capacity: 75 },
                                { month: 'Mar', installations: 18, capacity: 90 },
                                { month: 'Apr', installations: 22, capacity: 110 },
                                { month: 'May', installations: 25, capacity: 125 },
                                { month: 'Jun', installations: 20, capacity: 100 }
                            ]}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="installations" fill="#8884d8" name="Installations" />
                                <Bar dataKey="capacity" fill="#82ca9d" name="Capacity (kW)" />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Installation Status
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'Completed', value: summary.completedInstallations || 0 },
                                        { name: 'In Progress', value: (summary.totalInstallations - summary.completedInstallations - summary.pendingInstallations) || 0 },
                                        { name: 'Scheduled', value: summary.pendingInstallations || 0 }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {[0, 1, 2].map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
            </Grid>

            {/* Installation Table */}
            <Paper style={{ marginTop: '2rem' }}>
                <Typography variant="h6" style={{ padding: '1rem' }}>
                    Installation Details
                </Typography>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Installation ID</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Capacity (kW)</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Start Date</TableCell>
                                <TableCell>Completion Date</TableCell>
                                <TableCell>Technician</TableCell>
                                <TableCell>Duration</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {installationData.map((installation, index) => (
                                <TableRow key={index}>
                                    <TableCell>{installation.installationId}</TableCell>
                                    <TableCell>{installation.customer}</TableCell>
                                    <TableCell>{installation.capacity}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={installation.status}
                                            color={getStatusColor(installation.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {installation.startDate ? new Date(installation.startDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>
                                        {installation.completionDate ? new Date(installation.completionDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>{installation.technician}</TableCell>
                                    <TableCell>{installation.duration || '-'} days</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Container>
    )
}

export default InstallationReports
