import React, { useState, useEffect } from 'react'
import { Container, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Grid } from '@material-ui/core'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Email as EmailIcon, WhatsApp as WhatsAppIcon, GetApp as DownloadIcon } from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: theme.spacing(3),
        padding: theme.spacing(2),
        backgroundColor: 'white',
        borderRadius: theme.spacing(1),
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    tableContainer: {
        backgroundColor: 'white',
        borderRadius: theme.spacing(1),
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    addButton: {
        background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
        border: 0,
        borderRadius: 3,
        boxShadow: '0 3px 5px 2px rgba(102, 126, 234, .3)',
        color: 'white',
        height: 48,
        padding: '0 30px',
    }
}))

const Quotations = () => {
    const classes = useStyles()
    const [quotations, setQuotations] = useState([])
    const [open, setOpen] = useState(false)
    const [currentQuotation, setCurrentQuotation] = useState({
        quotationNumber: '',
        customer: { name: '', email: '', phone: '', address: '' },
        items: [],
        status: 'Draft',
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    })

    useEffect(() => {
        fetchQuotations()
    }, [])

    const fetchQuotations = async () => {
        try {
            const response = await fetch('/api/quotations')
            if (response.ok) {
                const data = await response.json()
                setQuotations(data.data || [])
            }
        } catch (error) {
            console.error('Error fetching quotations:', error)
        }
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Draft': return 'default'
            case 'Sent': return 'primary'
            case 'Viewed': return 'secondary'
            case 'Accepted': return 'primary'
            case 'Rejected': return 'secondary'
            case 'Expired': return 'default'
            default: return 'default'
        }
    }

    const handleNewQuotation = () => {
        // Go directly to residential quotation page
        window.location.href = '/solar-quotation-housing'
    }

    const handleSendEmail = async (quotationId) => {
        try {
            const response = await fetch(`/api/quotations/${quotationId}/send-email`, {
                method: 'POST'
            })
            if (response.ok) {
                alert('Quotation sent successfully!')
                fetchQuotations()
            }
        } catch (error) {
            console.error('Error sending email:', error)
        }
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this quotation?')) {
            try {
                const response = await fetch(`/api/quotations/${id}`, { method: 'DELETE' })
                if (response.ok) {
                    fetchQuotations()
                }
            } catch (error) {
                console.error('Error deleting quotation:', error)
            }
        }
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="lg">
                <div className={classes.header}>
                    <Typography variant="h4" component="h1">
                        Quotations Management
                    </Typography>
                    <Button
                        className={classes.addButton}
                        startIcon={<AddIcon />}
                        onClick={handleNewQuotation}
                    >
                        New Quotationsss
                    </Button>
                </div>

                <TableContainer component={Paper} className={classes.tableContainer}>
                    <Table>
                        <TableHead>
                            <TableRow style={{ backgroundColor: '#f5f5f5' }}>
                                <TableCell><strong>Quotation No.</strong></TableCell>
                                <TableCell><strong>Customer</strong></TableCell>
                                <TableCell><strong>Date</strong></TableCell>
                                <TableCell><strong>Valid Until</strong></TableCell>
                                <TableCell><strong>Amount</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                <TableCell><strong>Actions</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {quotations.map((quotation) => (
                                <TableRow key={quotation._id}>
                                    <TableCell>{quotation.quotationNumber}</TableCell>
                                    <TableCell>{quotation.customer?.name}</TableCell>
                                    <TableCell>{new Date(quotation.createdAt).toLocaleDateString('en-IN')}</TableCell>
                                    <TableCell>{new Date(quotation.validUntil).toLocaleDateString('en-IN')}</TableCell>
                                    <TableCell>₹{quotation.pricing?.grandTotal?.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <Chip 
                                            label={quotation.status} 
                                            color={getStatusColor(quotation.status)}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton 
                                            onClick={() => handleSendEmail(quotation._id)} 
                                            size="small"
                                            title="Send Email"
                                        >
                                            <EmailIcon />
                                        </IconButton>
                                        <IconButton 
                                            onClick={() => window.open(`/api/quotations/${quotation._id}/pdf`)} 
                                            size="small"
                                            title="Download PDF"
                                        >
                                            <DownloadIcon />
                                        </IconButton>
                                        <IconButton 
                                            onClick={() => handleDelete(quotation._id)} 
                                            size="small"
                                            title="Delete"
                                        >
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {quotations.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center">
                                        <Typography variant="body2" color="textSecondary">
                                            No quotations found. Click "New Quotation" to create one.
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Container>
        </div>
    )
}

export default Quotations
