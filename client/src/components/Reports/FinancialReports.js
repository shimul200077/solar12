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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { GetApp as ExportIcon, Refresh as RefreshIcon } from '@material-ui/icons'

const FinancialReports = () => {
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    })
    const [reportType, setReportType] = useState('monthly')
    const [financialData, setFinancialData] = useState([])
    const [summary, setSummary] = useState({
        totalRevenue: 0,
        totalExpenses: 0,
        netProfit: 0,
        profitMargin: 0,
        pendingPayments: 0,
        receivedPayments: 0
    })

    useEffect(() => {
        fetchFinancialData()
    }, [dateRange, reportType])

    const fetchFinancialData = async () => {
        try {
            const response = await fetch(`/api/reports/financial?startDate=${dateRange.startDate.toISOString()}&endDate=${dateRange.endDate.toISOString()}&type=${reportType}`)
            if (response.ok) {
                const data = await response.json()
                setFinancialData(data.chartData || [])
                setSummary(data.summary || {})
            }
        } catch (error) {
            console.error('Error fetching financial data:', error)
        }
    }

    const exportReport = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Date,Revenue,Expenses,Profit,Profit Margin\n"
            + financialData.map(row => `${row.date},${row.revenue},${row.expenses},${row.profit},${row.profitMargin}`).join("\n")
        
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `financial_report_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Financial Reports
                </Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchFinancialData}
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
                                Total Revenue
                            </Typography>
                            <Typography variant="h5" color="primary">
                                ₹{summary.totalRevenue?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Expenses
                            </Typography>
                            <Typography variant="h5" color="secondary">
                                ₹{summary.totalExpenses?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Net Profit
                            </Typography>
                            <Typography variant="h5" style={{ color: summary.netProfit >= 0 ? '#4caf50' : '#f44336' }}>
                                ₹{summary.netProfit?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Profit Margin
                            </Typography>
                            <Typography variant="h5" style={{ color: summary.profitMargin >= 0 ? '#4caf50' : '#f44336' }}>
                                {summary.profitMargin?.toFixed(1) || 0}%
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Payment Status Cards */}
            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} sm={6}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Pending Payments
                            </Typography>
                            <Typography variant="h5" color="secondary">
                                ₹{summary.pendingPayments?.toLocaleString() || 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Received Payments
                            </Typography>
                            <Typography variant="h5" color="primary">
                                ₹{summary.receivedPayments?.toLocaleString() || 0}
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
                            Revenue vs Expenses
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={financialData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="date" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="revenue" fill="#8884d8" name="Revenue" />
                                <Bar dataKey="expenses" fill="#82ca9d" name="Expenses" />
                                <Bar dataKey="profit" fill="#ffc658" name="Profit" />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Expense Breakdown
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={[
                                        { name: 'Materials', value: 40 },
                                        { name: 'Labor', value: 30 },
                                        { name: 'Transport', value: 15 },
                                        { name: 'Others', value: 15 }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {[0, 1, 2, 3].map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
            </Grid>

            {/* Profit Trend Chart */}
            <Paper style={{ padding: '1rem', marginTop: '2rem' }}>
                <Typography variant="h6" gutterBottom>
                    Profit Trend
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={financialData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="profit" stroke="#8884d8" strokeWidth={2} />
                        <Line type="monotone" dataKey="profitMargin" stroke="#82ca9d" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </Paper>

            {/* Detailed Financial Table */}
            <Paper style={{ marginTop: '2rem' }}>
                <Typography variant="h6" style={{ padding: '1rem' }}>
                    Detailed Financial Data
                </Typography>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Date</TableCell>
                                <TableCell align="right">Revenue</TableCell>
                                <TableCell align="right">Expenses</TableCell>
                                <TableCell align="right">Profit</TableCell>
                                <TableCell align="right">Profit Margin</TableCell>
                                <TableCell>Status</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {financialData.map((row, index) => (
                                <TableRow key={index}>
                                    <TableCell>{row.date}</TableCell>
                                    <TableCell align="right">₹{row.revenue?.toLocaleString()}</TableCell>
                                    <TableCell align="right">₹{row.expenses?.toLocaleString()}</TableCell>
                                    <TableCell align="right">₹{row.profit?.toLocaleString()}</TableCell>
                                    <TableCell align="right">{row.profitMargin?.toFixed(1)}%</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={row.profit >= 0 ? 'Profit' : 'Loss'}
                                            color={row.profit >= 0 ? 'primary' : 'secondary'}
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

export default FinancialReports
