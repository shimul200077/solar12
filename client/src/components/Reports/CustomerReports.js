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

const CustomerReports = () => {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    })
    const [customerData, setCustomerData] = useState([])
    const [summary, setSummary] = useState({
        totalCustomers: 0,
        newCustomers: 0,
        activeCustomers: 0,
        topCustomers: []
    })

    useEffect(() => {
        fetchCustomerData()
    }, [dateRange])

    const fetchCustomerData = async () => {
        try {
            const response = await fetch(`/api/reports/customers?startDate=${dateRange.startDate.toISOString()}&endDate=${dateRange.endDate.toISOString()}`)
            if (response.ok) {
                const data = await response.json()
                setCustomerData(data.customers || [])
                setSummary(data.summary || {})
            }
        } catch (error) {
            console.error('Error fetching customer data:', error)
        }
    }

    const exportReport = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Customer Name,Email,Phone,Total Orders,Total Spent,Last Order Date\n"
            + customerData.map(row => `${row.name},${row.email},${row.phone},${row.totalOrders},${row.totalSpent},${row.lastOrderDate}`).join("\n")
        
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `customer_report_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Customer Reports
                </Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchCustomerData}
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
                                Total Customers
                            </Typography>
                            <Typography variant="h5" color="primary">
                                {summary.totalCustomers || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                New Customers
                            </Typography>
                            <Typography variant="h5" color="secondary">
                                {summary.newCustomers || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Active Customers
                            </Typography>
                            <Typography variant="h5">
                                {summary.activeCustomers || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Retention Rate
                            </Typography>
                            <Typography variant="h5" style={{ color: '#4caf50' }}>
                                85%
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
                            Top Customers by Revenue
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={summary.topCustomers}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="totalSpent" fill="#8884d8" />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Customer Segments
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'VIP', value: 15 },
                                        { name: 'Regular', value: 60 },
                                        { name: 'New', value: 25 }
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

            {/* Customer Table */}
            <Paper style={{ marginTop: '2rem' }}>
                <Typography variant="h6" style={{ padding: '1rem' }}>
                    Customer Details
                </Typography>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Customer Name</TableCell>
                                <TableCell>Email</TableCell>
                                <TableCell>Phone</TableCell>
                                <TableCell align="right">Total Orders</TableCell>
                                <TableCell align="right">Total Spent</TableCell>
                                <TableCell>Last Order</TableCell>
                                <TableCell>Status</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {customerData.map((customer, index) => (
                                <TableRow key={index}>
                                    <TableCell>{customer.name}</TableCell>
                                    <TableCell>{customer.email}</TableCell>
                                    <TableCell>{customer.phone}</TableCell>
                                    <TableCell align="right">{customer.totalOrders}</TableCell>
                                    <TableCell align="right">₹{customer.totalSpent?.toLocaleString()}</TableCell>
                                    <TableCell>
                                        {customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={customer.status || 'Active'}
                                            color={customer.status === 'VIP' ? 'primary' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Container>
    )
}

export default CustomerReports
