import React, { useState, useEffect } from 'react';
import {
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
    Button,
    IconButton,
    Chip,
    Box,
    TextField,
    InputAdornment,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions
} from '@material-ui/core';
import {
    GetApp as DownloadIcon,
    Visibility as ViewIcon,
    Send as SendIcon,
    Search as SearchIcon,
    Email as EmailIcon
} from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
    container: {
        padding: '20px',
        maxWidth: '1200px',
        margin: '0 auto'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        padding: '20px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderRadius: '8px'
    },
    searchBox: {
        marginBottom: '20px',
        '& .MuiOutlinedInput-root': {
            backgroundColor: 'white'
        }
    },
    tableContainer: {
        borderRadius: '8px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
    },
    tableHeader: {
        backgroundColor: '#f5f5f5',
        '& .MuiTableCell-head': {
            fontWeight: 'bold',
            color: '#333'
        }
    },
    actionButtons: {
        display: 'flex',
        gap: '5px'
    },
    statusChip: {
        fontWeight: 'bold'
    },
    emptyState: {
        textAlign: 'center',
        padding: '40px',
        color: '#666'
    }
}));

const QuotationHistory = () => {
    const classes = useStyles();
    const [quotations, setQuotations] = useState([]);
    const [filteredQuotations, setFilteredQuotations] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [viewDialog, setViewDialog] = useState(false);
    const [selectedQuotation, setSelectedQuotation] = useState(null);

    // Fetch quotations from API
    useEffect(() => {
        fetchQuotations();
    }, []);

    const fetchQuotations = async () => {
        try {
            setLoading(true);
            const response = await fetch('/api/quotation-history/all');
            const result = await response.json();
            
            if (result.success) {
                setQuotations(result.data);
                setFilteredQuotations(result.data);
            } else {
                console.error('Failed to fetch quotations:', result.message);
                setQuotations([]);
                setFilteredQuotations([]);
            }
        } catch (error) {
            console.error('Error fetching quotations:', error);
            setQuotations([]);
            setFilteredQuotations([]);
        } finally {
            setLoading(false);
        }
    };

    // Search functionality
    useEffect(() => {
        const filtered = quotations.filter(quotation =>
            quotation.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            quotation.quotationNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
            quotation.customerEmail.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredQuotations(filtered);
    }, [searchTerm, quotations]);

    const handleDownload = async (quotation) => {
        try {
            const response = await fetch('/api/quotation-history/download-pdf', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ quotationId: quotation._id })
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${quotation.quotationNo}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            }
        } catch (error) {
            console.error('Download error:', error);
            alert('Failed to download PDF');
        }
    };

    const handleView = (quotation) => {
        setSelectedQuotation(quotation);
        setViewDialog(true);
    };

    const handleResendEmail = async (quotation) => {
        try {
            const response = await fetch('/api/email/send-quotation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    to: quotation.customerEmail,
                    subject: `Solar Quotation - ${quotation.quotationNo}`,
                    message: 'Please find your solar quotation attached.',
                    quotationData: quotation.quotationData,
                    equipmentTotal: quotation.equipmentTotal,
                    servicesTotal: quotation.servicesTotal,
                    subtotal: quotation.subtotal,
                    cgst: quotation.cgst,
                    sgst: quotation.sgst,
                    totalGst: quotation.totalGst,
                    grandTotal: quotation.grandTotal
                })
            });

            const result = await response.json();
            if (result.success) {
                alert('Quotation resent successfully via email!');
            } else {
                alert('Failed to resend quotation via email');
            }
        } catch (error) {
            console.error('Resend error:', error);
            alert('Failed to resend quotation via email');
        }
    };

    const handleResendWhatsApp = async (quotation) => {
        try {
            const response = await fetch('/api/whatsapp/send-quotation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    phoneNumber: quotation.customerPhone,
                    quotationData: quotation.quotationData,
                    equipmentTotal: quotation.equipmentTotal,
                    servicesTotal: quotation.servicesTotal,
                    subtotal: quotation.subtotal,
                    cgst: quotation.cgst,
                    sgst: quotation.sgst,
                    totalGst: quotation.totalGst,
                    grandTotal: quotation.grandTotal
                })
            });

            const result = await response.json();
            if (result.success) {
                alert('Quotation resent successfully via WhatsApp!');
            } else {
                alert('Failed to resend quotation via WhatsApp');
            }
        } catch (error) {
            console.error('Resend error:', error);
            alert('Failed to resend quotation via WhatsApp');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'sent': return 'success';
            case 'draft': return 'warning';
            case 'failed': return 'error';
            default: return 'default';
        }
    };

    const getSentViaIcon = (sentVia) => {
        switch (sentVia) {
            case 'email': return <EmailIcon fontSize="small" />;
            case 'whatsapp': return <SendIcon fontSize="small" />;
            default: return null;
        }
    };

    if (loading) {
        return (
            <Box className={classes.container}>
                <Typography variant="h6">Loading quotation history...</Typography>
            </Box>
        );
    }

    return (
        <Box className={classes.container}>
            {/* Header */}
            <Paper className={classes.header} elevation={0}>
                <div>
                    <Typography variant="h4" component="h1">
                        Quotation History
                    </Typography>
                    <Typography variant="subtitle1">
                        Manage and track all your solar quotations
                    </Typography>
                </div>
                <Typography variant="h6">
                    Total: {quotations.length} Quotations
                </Typography>
            </Paper>

            {/* Search */}
            <TextField
                className={classes.searchBox}
                fullWidth
                placeholder="Search by customer name, quotation number, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon />
                        </InputAdornment>
                    ),
                }}
            />

            {/* Table */}
            <TableContainer component={Paper} className={classes.tableContainer}>
                <Table>
                    <TableHead className={classes.tableHeader}>
                        <TableRow>
                            <TableCell>Quotation No.</TableCell>
                            <TableCell>Customer</TableCell>
                            <TableCell>Contact</TableCell>
                            <TableCell>Date</TableCell>
                            <TableCell>System</TableCell>
                            <TableCell align="right">Amount</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Sent Via</TableCell>
                            <TableCell align="center">Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredQuotations.length > 0 ? (
                            filteredQuotations.map((quotation) => (
                                <TableRow key={quotation.id} hover>
                                    <TableCell>
                                        <Typography variant="body2" fontWeight="bold">
                                            {quotation.quotationNo}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">
                                            {quotation.customerName}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            {quotation.customerEmail}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2">
                                            {quotation.customerPhone}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        {new Date(quotation.date).toLocaleDateString('en-IN')}
                                    </TableCell>
                                    <TableCell>
                                        {quotation.systemCapacity}
                                    </TableCell>
                                    <TableCell align="right">
                                        <Typography variant="body2" fontWeight="bold" color="primary">
                                            ₹{quotation.amount.toLocaleString()}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={quotation.status.toUpperCase()}
                                            color={getStatusColor(quotation.status)}
                                            size="small"
                                            className={classes.statusChip}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        {getSentViaIcon(quotation.sentVia)}
                                        {quotation.sentVia && (
                                            <Typography variant="caption" style={{ marginLeft: '5px' }}>
                                                {quotation.sentVia}
                                            </Typography>
                                        )}
                                    </TableCell>
                                    <TableCell align="center">
                                        <Box className={classes.actionButtons}>
                                            <Tooltip title="View Details">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleView(quotation)}
                                                >
                                                    <ViewIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Download PDF">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleDownload(quotation)}
                                                >
                                                    <DownloadIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Resend via Email">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleResendEmail(quotation)}
                                                >
                                                    <EmailIcon />
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title="Resend via WhatsApp">
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleResendWhatsApp(quotation)}
                                                >
                                                    <SendIcon />
                                                </IconButton>
                                            </Tooltip>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={9} className={classes.emptyState}>
                                    <Typography variant="h6" color="textSecondary">
                                        No quotations found
                                    </Typography>
                                    <Typography variant="body2" color="textSecondary">
                                        {searchTerm ? 'Try adjusting your search terms' : 'Start creating quotations to see them here'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* View Dialog */}
            <Dialog open={viewDialog} onClose={() => setViewDialog(false)} maxWidth="md" fullWidth>
                <DialogTitle>
                    Quotation Details - {selectedQuotation?.quotationNo}
                </DialogTitle>
                <DialogContent>
                    {selectedQuotation && (
                        <Box>
                            <Typography variant="h6" gutterBottom>Customer Information</Typography>
                            <Typography><strong>Name:</strong> {selectedQuotation.customerName}</Typography>
                            <Typography><strong>Email:</strong> {selectedQuotation.customerEmail}</Typography>
                            <Typography><strong>Phone:</strong> {selectedQuotation.customerPhone}</Typography>
                            <Typography><strong>System Capacity:</strong> {selectedQuotation.systemCapacity}</Typography>
                            <Typography><strong>Amount:</strong> ₹{selectedQuotation.amount.toLocaleString()}</Typography>
                            <Typography><strong>Date:</strong> {new Date(selectedQuotation.date).toLocaleDateString('en-IN')}</Typography>
                            <Typography><strong>Status:</strong> {selectedQuotation.status}</Typography>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setViewDialog(false)}>Close</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default QuotationHistory;
