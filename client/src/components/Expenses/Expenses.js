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
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions
} from '@material-ui/core'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, GetApp as ExportIcon, Refresh as RefreshIcon } from '@material-ui/icons'

const Expenses = () => {
    const [expenses, setExpenses] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [dateRange, setDateRange] = useState({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        endDate: new Date()
    })
    const [currentExpense, setCurrentExpense] = useState({
        expenseNumber: '',
        category: 'Materials',
        description: '',
        amount: 0,
        expenseDate: '',
        vendor: '',
        paymentMethod: 'Cash',
        receipt: '',
        notes: ''
    })
    const [summary, setSummary] = useState({
        totalExpenses: 0,
        categoryBreakdown: []
    })

    useEffect(() => {
        fetchExpenses()
    }, [dateRange])

    const fetchExpenses = async () => {
        try {
            const response = await fetch(`/api/expenses?startDate=${dateRange.startDate.toISOString()}&endDate=${dateRange.endDate.toISOString()}`)
            if (response.ok) {
                const data = await response.json()
                setExpenses(data.data || [])
                setSummary(data.summary || {})
            }
        } catch (error) {
            console.error('Error fetching expenses:', error)
        }
    }

    const handleSubmit = async () => {
        try {
            if (!currentExpense.expenseNumber || !currentExpense.description || !currentExpense.amount) {
                alert('Please fill in all required fields: Expense Number, Description, and Amount')
                return
            }

            const expenseData = {
                ...currentExpense,
                amount: parseFloat(currentExpense.amount) || 0
            }
            
            const url = editMode ? `/api/expenses/${currentExpense._id}` : '/api/expenses'
            const method = editMode ? 'PUT' : 'POST'
            
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(expenseData)
            })

            if (response.ok) {
                alert('Expense saved successfully!')
                fetchExpenses()
                handleClose()
            } else {
                const errorData = await response.json()
                alert(`Error: ${errorData.message || 'Failed to save expense'}`)
            }
        } catch (error) {
            console.error('Error saving expense:', error)
            alert(`Network error: ${error.message}`)
        }
    }

    const handleEdit = (expense) => {
        setCurrentExpense(expense)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this expense?')) {
            try {
                const response = await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchExpenses()
                }
            } catch (error) {
                console.error('Error deleting expense:', error)
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentExpense({
            expenseNumber: '',
            category: 'Materials',
            description: '',
            amount: 0,
            expenseDate: '',
            vendor: '',
            paymentMethod: 'Cash',
            receipt: '',
            notes: ''
        })
    }

    const exportReport = () => {
        const csvContent = "data:text/csv;charset=utf-8," 
            + "Expense Number,Category,Description,Amount,Date,Vendor,Payment Method\n"
            + expenses.map(row => `${row.expenseNumber},${row.category},${row.description},${row.amount},${row.expenseDate},${row.vendor},${row.paymentMethod}`).join("\n")
        
        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `expenses_report_${new Date().toISOString().split('T')[0]}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    const getCategoryColor = (category) => {
        switch (category) {
            case 'Materials': return 'primary'
            case 'Labor': return 'secondary'
            case 'Transport': return 'default'
            case 'Office': return 'primary'
            case 'Marketing': return 'secondary'
            default: return 'default'
        }
    }

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

    return (
        <Container maxWidth="lg" style={{ marginTop: '2rem' }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h4" component="h1">
                    Expense Management
                </Typography>
                <Box>
                    <Button
                        variant="outlined"
                        startIcon={<RefreshIcon />}
                        onClick={fetchExpenses}
                        style={{ marginRight: '1rem' }}
                    >
                        Refresh
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<ExportIcon />}
                        onClick={exportReport}
                        style={{ marginRight: '1rem' }}
                    >
                        Export
                    </Button>
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<AddIcon />}
                        onClick={() => setOpen(true)}
                    >
                        Add Expense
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
                                This Month
                            </Typography>
                            <Typography variant="h5">
                                ₹{expenses.filter(e => new Date(e.expenseDate).getMonth() === new Date().getMonth()).reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Average per Day
                            </Typography>
                            <Typography variant="h5">
                                ₹{expenses.length > 0 ? (summary.totalExpenses / 30).toFixed(0) : 0}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>
                                Total Records
                            </Typography>
                            <Typography variant="h5">
                                {expenses.length}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Charts */}
            <Grid container spacing={3} style={{ marginBottom: '2rem' }}>
                <Grid item xs={12} md={8}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Monthly Expense Trend
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={[
                                { month: 'Jan', amount: 50000 },
                                { month: 'Feb', amount: 65000 },
                                { month: 'Mar', amount: 45000 },
                                { month: 'Apr', amount: 70000 },
                                { month: 'May', amount: 55000 },
                                { month: 'Jun', amount: 60000 }
                            ]}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="month" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="amount" fill="#8884d8" />
                            </BarChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
                <Grid item xs={12} md={4}>
                    <Paper style={{ padding: '1rem' }}>
                        <Typography variant="h6" gutterBottom>
                            Category Breakdown
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={summary.categoryBreakdown || [
                                        { name: 'Materials', value: 40 },
                                        { name: 'Labor', value: 30 },
                                        { name: 'Transport', value: 15 },
                                        { name: 'Office', value: 10 },
                                        { name: 'Others', value: 5 }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                >
                                    {[0, 1, 2, 3, 4].map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>
            </Grid>

            {/* Expenses Table */}
            <Paper>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow>
                                <TableCell>Expense #</TableCell>
                                <TableCell>Category</TableCell>
                                <TableCell>Description</TableCell>
                                <TableCell align="right">Amount</TableCell>
                                <TableCell>Date</TableCell>
                                <TableCell>Vendor</TableCell>
                                <TableCell>Payment Method</TableCell>
                                <TableCell>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {expenses.map((expense) => (
                                <TableRow key={expense._id}>
                                    <TableCell>{expense.expenseNumber}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={expense.category}
                                            color={getCategoryColor(expense.category)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>{expense.description}</TableCell>
                                    <TableCell align="right">₹{expense.amount?.toLocaleString()}</TableCell>
                                    <TableCell>
                                        {expense.expenseDate ? new Date(expense.expenseDate).toLocaleDateString() : '-'}
                                    </TableCell>
                                    <TableCell>{expense.vendor || '-'}</TableCell>
                                    <TableCell>{expense.paymentMethod}</TableCell>
                                    <TableCell>
                                        <Button
                                            size="small"
                                            onClick={() => handleEdit(expense)}
                                            startIcon={<EditIcon />}
                                        >
                                            Edit
                                        </Button>
                                        <Button
                                            size="small"
                                            color="secondary"
                                            onClick={() => handleDelete(expense._id)}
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

            {/* Add/Edit Dialog */}
            <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
                <DialogTitle>{editMode ? 'Edit Expense' : 'Add New Expense'}</DialogTitle>
                <DialogContent>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Expense Number"
                                value={currentExpense.expenseNumber}
                                onChange={(e) => setCurrentExpense({...currentExpense, expenseNumber: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Category</InputLabel>
                                <Select
                                    value={currentExpense.category}
                                    onChange={(e) => setCurrentExpense({...currentExpense, category: e.target.value})}
                                >
                                    <MenuItem value="Materials">Materials</MenuItem>
                                    <MenuItem value="Labor">Labor</MenuItem>
                                    <MenuItem value="Transport">Transport</MenuItem>
                                    <MenuItem value="Office">Office</MenuItem>
                                    <MenuItem value="Marketing">Marketing</MenuItem>
                                    <MenuItem value="Utilities">Utilities</MenuItem>
                                    <MenuItem value="Others">Others</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Description"
                                value={currentExpense.description}
                                onChange={(e) => setCurrentExpense({...currentExpense, description: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Amount"
                                type="number"
                                value={currentExpense.amount}
                                onChange={(e) => setCurrentExpense({...currentExpense, amount: e.target.value})}
                                margin="normal"
                                required
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Expense Date"
                                type="date"
                                value={currentExpense.expenseDate}
                                onChange={(e) => setCurrentExpense({...currentExpense, expenseDate: e.target.value})}
                                margin="normal"
                                InputLabelProps={{ shrink: true }}
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField
                                fullWidth
                                label="Vendor"
                                value={currentExpense.vendor}
                                onChange={(e) => setCurrentExpense({...currentExpense, vendor: e.target.value})}
                                margin="normal"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Payment Method</InputLabel>
                                <Select
                                    value={currentExpense.paymentMethod}
                                    onChange={(e) => setCurrentExpense({...currentExpense, paymentMethod: e.target.value})}
                                >
                                    <MenuItem value="Cash">Cash</MenuItem>
                                    <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                                    <MenuItem value="Cheque">Cheque</MenuItem>
                                    <MenuItem value="UPI">UPI</MenuItem>
                                    <MenuItem value="Credit Card">Credit Card</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Notes"
                                multiline
                                rows={3}
                                value={currentExpense.notes}
                                onChange={(e) => setCurrentExpense({...currentExpense, notes: e.target.value})}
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

export default Expenses
