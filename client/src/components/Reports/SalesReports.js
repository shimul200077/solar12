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
import { DatePicker } from '@material-ui/pickers'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { GetApp as ExportIcon, Refresh as RefreshIcon } from '@material-ui/icons'

const SalesReports = () => {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    })
    const [reportType, setReportType] = useState('monthly')
    const [salesData, setSalesData] = useState([])
    const [summary, setSummary] = useState({
        totalSales: 0,
        totalOrders: 0,
        averageOrderValue: 0,
        topProducts: []
    })

    useEffect(() => {
        fetchSalesData()
    }, [dateRange, reportType])

    const fetchSalesData = async () => {
        try {
            const response = await fetch(`/api/reports/sales?startDate=${dateRange.startDate.toISOString()}&endDate=${dateRange.endDate.toISOString()}&type=${reportType}`)
            if (response.ok) {
                const data = await response.json()
                setSalesData(data.chartData || [])
                setSummary(data.summary || {})
            }
        } catch (error) {
            console.error('Error fetching sales data:', error)
        }
    }

    const exportReport = () => {
        // Export functionality
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Date,Sales,Orders,Average Order Value\n"
            + salesData.map(row => `${row.date},${row.sales},${row.orders},${row.avgOrderValue}`).join("\n")
        
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `sales_report_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Sales Reports
                </Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchSalesData}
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
                    <Grid item xs={12} sm={3}>
                        <FormControl fullWidth>
                            <InputLabel>Report Type</InputLabel>
                            <Select
                                value={reportType}
                                onChange={(e) => setReportType(e.target.value)}
                            >
                                <MenuItem value="daily">Daily</MenuItem>
                                <MenuItem value="weekly">Weekly</MenuItem>
                                <MenuItem value="monthly">Monthly</MenuItem>
                                <MenuItem value="yearly">Yearly</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                        <TextField
                            fullWidth
                            label="Start Date"
                            type="date"
                            value={dateRange.startDate.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange({...dateRange, startDate: new Date(e.target.value)})}
                            InputLabelProps={{ shrink: true }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={3}>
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
                                Total Sales
                            </Typography>
                            <Typography variant="h5" color="primary">
                                ₹{summary.totalSales?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Orders
                            </Typography>
                            <Typography variant="h5" color="secondary">
                                {summary.totalOrders || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Average Order Value
                            </Typography>
                            <Typography variant="h5">
                                ₹{summary.averageOrderValue?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Growth Rate
                            </Typography>
                            <Typography variant="h5" style={{ color: '#4caf50' }}>
                                +12.5%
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
                            Sales Trend
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={salesData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Line type="monotone" dataKey="sales" stroke="#8884d8" strokeWidth={2} />
                                <Line type="monotone" dataKey="orders" stroke="#82ca9d" strokeWidth={2} />
                            </LineChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Top Products
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={summary.topProducts}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {summary.topProducts?.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
            </Grid>

            {/* Detailed Table */}
            <Paper style={{ marginTop: '2rem' }}>
                <Typography variant="h6" style={{ padding: '1rem' }}>
                    Detailed Sales Data
                </Typography>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Date</TableCell>
                                <TableCell align="right">Sales Amount</TableCell>
                                <TableCell align="right">Orders</TableCell>
                                <TableCell align="right">Average Order Value</TableCell>
                                <TableCell align="right">Growth</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {salesData.map((row, index) => (
                                <TableRow key={index}>
                                    <TableCell>{row.date}</TableCell>
                                    <TableCell align="right">₹{row.sales?.toLocaleString()}</TableCell>
                                    <TableCell align="right">{row.orders}</TableCell>
                                    <TableCell align="right">₹{row.avgOrderValue?.toLocaleString()}</TableCell>
                                    <TableCell align="right">
                                        <Chip
                                            label={`${row.growth > 0 ? '+' : ''}${row.growth}%`}
                                            color={row.growth > 0 ? 'primary' : 'secondary'}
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

export default SalesReports
