import React, { useState } from 'react'
import { 
    Container, 
    Grid, 
    Paper, 
    Typography, 
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Divider,
    Box,
    TextField,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Snackbar
} from '@material-ui/core'
import { 
    GetApp as DownloadIcon,
    Email as EmailIcon,
    Print as PrintIcon,
    Edit as EditIcon,
    Add as AddIcon,
    Delete as DeleteIcon,
    Save as SaveIcon,
    Cancel as CancelIcon,
    WhatsApp as WhatsAppIcon
} from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
    root: {
        padding: theme.spacing(3),
        backgroundColor: '#f5f5f5',
        minHeight: '100vh'
    },
    quotationPaper: {
        padding: theme.spacing(4),
        backgroundColor: 'white',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
    },
    header: {
        textAlign: 'center',
        marginBottom: theme.spacing(4),
        padding: theme.spacing(2),
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        borderRadius: theme.spacing(1)
    },
    companyInfo: {
        marginBottom: theme.spacing(3)
    },
    customerInfo: {
        marginBottom: theme.spacing(3)
    },
    systemSpecs: {
        backgroundColor: '#f8f9fa',
        padding: theme.spacing(2),
        borderRadius: theme.spacing(1),
        marginBottom: theme.spacing(3)
    },
    totalSection: {
        backgroundColor: '#e3f2fd',
        padding: theme.spacing(2),
        borderRadius: theme.spacing(1),
        marginTop: theme.spacing(2)
    },
    actionButtons: {
        marginTop: theme.spacing(3),
        display: 'flex',
        gap: theme.spacing(1),
        justifyContent: 'center'
    },
    editableField: {
        '& .MuiInputBase-input': {
            padding: '4px 8px',
            fontSize: '0.875rem'
        }
    },
    addItemButton: {
        marginBottom: theme.spacing(2)
    }
}))

const SolarQuotation = ({ projectData }) => {
    const classes = useStyles()
    const API = (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API) || ''
    const [isEditing, setIsEditing] = useState(false)
    const [emailDialog, setEmailDialog] = useState(false)
    const [emailData, setEmailData] = useState(() => ({ to: '', subject: '', message: '' }))
    const [whatsappDialog, setWhatsappDialog] = useState(false)
    const [whatsappData, setWhatsappData] = useState(() => ({ to: '' }))
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })
    
    // Editable quotation data
    const [quotationData, setQuotationData] = useState({
        quotationNo: 'SQ-2025-001',
        date: new Date().toISOString().split('T')[0],
        validTill: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        customer: {
            name: '',
            address: '',
            phone: '+91',
            email: ''
        },
        company: {
            name: 'Adroit Solar Solutions',
            address: '53-Residency Garden, Bareilly-243122',
            phone: '+91 9653535555',
            email: 'adroitsolarsolutions@gmail.com',
            gst: '09ABZPG6099F3ZT',
            bank: {
                name: '',
                accountName: '',
                accountNumber: '',
                ifsc: ''
            }
        },
        system: {
            capacity: '3 kW',
            panelType: 'Monocrystalline',
            panelWattage: '550W',
            numberOfPanels: 6,
            inverterType: 'Inverter',
            inverterCapacity: '3 kW',
            roofArea: '200 sq ft',
            estimatedGeneration: '10-12 units/day'
        },
        equipment: [
            { item: 'Solar Panels (540W Mono)', hsn: '85414011', brand: 'Tata Solar', quantity: 10, unit: 'pcs', rate: 15000, amount: 150000, gst: { rate: 18 } },
            { item: 'String Inverter (5kW)', hsn: '85044090', brand: 'Luminous', quantity: 1, unit: 'unit', rate: 45000, amount: 45000, gst: { rate: 18 } },
          
        ],
        services: [
            { service: 'Installation & Commissioning', amount: 30000 },
            { service: 'Transportation', amount: 8000 },
            { service: 'Government Liaison & Documentation', amount: 15000 }
        ],
        terms: [
            'Offer price may vary after detailed site survey or with change in site conditions',
            'Customer shall provide electricity and water connection during installation & commissioning',
            'Customer shall provide suitable and safe space to keep the material during installation & commissioning',
            'Installation timeline: 3–5 working days after approval',
            'Payment terms: 30% advance, 40% on material delivery, 30% on completion',
            'Government subsidy assistance included',
            'Net metering setup and grid connection included',
            
          ],
        gstRates: {
            cgst: 9,
            sgst: 9
        }
    })

    // Calculate totals from per-item GST rates (handles mixed slabs)
    const equipmentTotal = quotationData?.equipment?.reduce((sum, item) => sum + (item?.amount || 0), 0) || 0
    const servicesTotal = 0
    const subtotal = equipmentTotal
    // Per-slab breakdown map
    const gstBreakdown = new Map() // rate -> { gst, cgst, sgst }
    quotationData?.equipment?.forEach(it => {
        const amt = Number(it?.amount) || (Number(it?.quantity||0) * Number(it?.rate||0))
        const pct = (it?.gst?.rate != null) ? Number(it.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0))
        const gstAmt = (amt * pct) / 100
        const prev = gstBreakdown.get(pct) || { gst: 0, cgst: 0, sgst: 0 }
        prev.gst += gstAmt; prev.cgst += gstAmt/2; prev.sgst += gstAmt/2
        gstBreakdown.set(pct, prev)
    })
    let cgst = 0, sgst = 0
    gstBreakdown.forEach(v => { cgst += v.cgst; sgst += v.sgst })
    const totalGst = cgst + sgst
    const grandTotal = subtotal + totalGst
    // Prepare slab-wise rows for rendering: [{rate, cgst, sgst}]
    const gstRows = Array.from(gstBreakdown.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([rate, vals]) => ({ rate, cgst: Math.round(vals.cgst), sgst: Math.round(vals.sgst) }))

    // Handle field changes with better error handling
    const handleFieldChange = (section, field, value, index = null) => {
        try {
            setQuotationData(prev => {
                if (!prev) return { quotationNo: 'SQ-001', date: new Date().toISOString().split('T')[0], validTill: new Date().toISOString().split('T')[0], customer: {}, company: {}, system: {}, equipment: [], services: [], terms: [] };
                
                if (index !== null) {
                    if (!prev[section] || !Array.isArray(prev[section])) return prev;
                    const newArray = [...prev[section]]
                    if (!newArray[index]) return prev;
                    
                    newArray[index] = { ...newArray[index], [field]: value }
                    if (section === 'equipment' && (field === 'quantity' || field === 'rate')) {
                        newArray[index].amount = (newArray[index].quantity || 0) * (newArray[index].rate || 0)
                    }
                    return { ...prev, [section]: newArray }
                } else if (section && typeof prev[section] === 'object' && !Array.isArray(prev[section])) {
                    return { ...prev, [section]: { ...prev[section], [field]: value } }
                } else {
                    return { ...prev, [field]: value }
                }
            })
        } catch (error) {
            console.error('Field change error:', error);
        }
    }

    // Helper to update nested bank fields under company
    const handleBankChange = (field, value) => {
        try {
            setQuotationData(prev => ({
                ...prev,
                company: {
                    ...prev.company,
                    bank: {
                        ...(prev.company?.bank || {}),
                        [field]: value
                    }
                }
            }))
        } catch (error) {
            console.error('Bank field change error:', error)
        }
    }

    // Add new equipment item
    const addEquipmentItem = () => {
        const newItem = {
            item: 'New Item',
            brand: 'Brand',
            quantity: 1,
            unit: 'pcs',
            rate: 0,
            amount: 0
        }
        setQuotationData(prev => ({
            ...prev,
            equipment: [...prev.equipment, newItem]
        }))
    }

    // Remove equipment item
    const removeEquipmentItem = (index) => {
        setQuotationData(prev => ({
            ...prev,
            equipment: prev.equipment.filter((_, i) => i !== index)
        }))
    }

    // Add new service item
    const addServiceItem = () => {
        const newService = {
            service: 'New Service',
            amount: 0
        }
        setQuotationData(prev => ({
            ...prev,
            services: [...prev.services, newService]
        }))
    }

    // Remove service item
    const removeServiceItem = (index) => {
        setQuotationData(prev => ({
            ...prev,
            services: prev.services.filter((_, i) => i !== index)
        }))
    }

    // Handle WhatsApp sending
    const handleWhatsAppSend = async () => {
        try {
            // Validate phone number
            if (!whatsappData.to || !whatsappData.to.startsWith('+')) {
                setSnackbar({
                    open: true,
                    message: 'Please enter a valid phone number with country code (e.g., +919876543210)',
                    severity: 'error'
                });
                return;
            }

            // Prepare data for backend WhatsApp service
            const whatsappPayload = {
                to: whatsappData.to,
                quotationData,
                equipmentTotal,
                servicesTotal,
                subtotal,
                cgst,
                sgst,
                totalGst,
                grandTotal
            };

            const response = await fetch(`${API}/api/whatsapp/send-quotation`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(whatsappPayload)
            });

            const result = await response.json();
            
            if (result.success) {
                setSnackbar({
                    open: true,
                    message: 'Quotation sent successfully via WhatsApp!',
                    severity: 'success'
                });
                setWhatsappDialog(false);
                setWhatsappData({ to: '' });
            } else {
                throw new Error(result.message || 'Failed to send WhatsApp message');
            }
        } catch (error) {
            console.error('WhatsApp sending error:', error);
            setSnackbar({
                open: true,
                message: `Failed to send WhatsApp: ${error.message}`,
                severity: 'error'
            });
        }
    };

    // Handle email sending
    const handleEmailSend = async () => {
        try {
            // Prepare data for backend email service
            const emailPayload = {
                to: emailData.to,
                subject: emailData.subject,
                message: emailData.message,
                quotationData,
                equipmentTotal,
                servicesTotal,
                subtotal,
                cgst,
                sgst,
                totalGst,
                grandTotal
            };

            // Send email via backend API
            const response = await fetch(`${API}/api/email/send-quotation`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(emailPayload)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                throw new Error(`Expected JSON response but got: ${contentType}. Response: ${text.substring(0, 200)}`);
            }

            const result = await response.json();

            if (result.success) {
                setSnackbar({
                    open: true,
                    message: 'Quotation sent successfully via email!',
                    severity: 'success'
                });
                setEmailDialog(false);
                setEmailData({ to: '', subject: '', message: '' });
            } else {
                throw new Error(result.message || 'Failed to send email');
            }
        } catch (error) {
            console.error('Email sending error:', error);
            setSnackbar({
                open: true,
                message: `Failed to send email: ${error.message}`,
                severity: 'error'
            });
        }
    }

    // Download PDF functionality
    const handleDownloadPDF = async () => {
        try {
            const response = await fetch(`${API}/api/quotation/generate-pdf`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    quotationData,
                    equipmentTotal,
                    servicesTotal,
                    subtotal,
                    cgst,
                    sgst,
                    totalGst,
                    grandTotal
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`HTTP error! status: ${response.status} - ${errText?.slice(0,200)}`);
            }

            const contentType = response.headers.get('content-type') || '';
            if (!contentType.includes('application/pdf')) {
                const text = await response.text();
                throw new Error(`Unexpected content-type: ${contentType}. Body: ${text?.slice(0,200)}`);
            }

            // Read as ArrayBuffer and create a PDF Blob explicitly
            const arrayBuffer = await response.arrayBuffer();
            if (!arrayBuffer || arrayBuffer.byteLength === 0) {
                throw new Error('Empty PDF received');
            }
            const pdfBlob = new Blob([arrayBuffer], { type: 'application/pdf' });

            // Safety check: ensure blob has data
            if (!pdfBlob || pdfBlob.size === 0) {
                throw new Error('Generated PDF blob is empty');
            }

            const url = window.URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `Solar_Quotation_${quotationData.quotationNo}.pdf`;
            document.body.appendChild(a);
            a.click();
            // Clean up: give the browser time to finish reading the blob before revoking
            setTimeout(() => {
                try { window.URL.revokeObjectURL(url); } catch (_) {}
                try { document.body.removeChild(a); } catch (_) {}
            }, 5000);

            setSnackbar({
                open: true,
                message: 'PDF downloaded successfully!',
                severity: 'success'
            });
        } catch (error) {
            console.error('PDF download error:', error);
            setSnackbar({
                open: true,
                message: `Failed to download PDF: ${error.message}`,
                severity: 'error'
            });
        }
    }

    // Save quotation
    const handleSave = () => {
        setSnackbar({
            open: true,
            message: 'Quotation saved successfully!',
            severity: 'success'
        })
        setIsEditing(false)
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="lg">
                <Paper className={classes.quotationPaper}>
                    {/* Header */}
                    <div className={classes.header}>
                        <Typography variant="h3" style={{ fontWeight: 'bold', marginBottom: 8 }}>
                            QUOTATION
                        </Typography>
                        <Typography variant="h6">
                            Clean Energy Solutions for Your Home
                        </Typography>
                    </div>

                    {/* Company & Customer Info */}
                    <Grid container spacing={4}>
                        <Grid item xs={12} md={6}>
                            <div className={classes.companyInfo}>
                                <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 8 }}>
                                    FROM:
                                </Typography>
                                {isEditing ? (
                                    <Grid container spacing={1}>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Company Name"
                                                value={quotationData.company.name}
                                                onChange={(e) => handleFieldChange('company', 'name', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Address"
                                                multiline
                                                rows={2}
                                                value={quotationData.company.address}
                                                onChange={(e) => handleFieldChange('company', 'address', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Phone"
                                                value={quotationData.company.phone}
                                                onChange={(e) => handleFieldChange('company', 'phone', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="GST"
                                                value={quotationData.company.gst}
                                                onChange={(e) => handleFieldChange('company', 'gst', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Email"
                                                value={quotationData.company.email}
                                                onChange={(e) => handleFieldChange('company', 'email', e.target.value)}
                                                className={classes.editableField}
                                            />
                                        </Grid>
                                        {/* Bank Details */}
                                        <Grid item xs={12}>
                                            <Divider style={{ margin: '8px 0' }} />
                                            <Typography variant="subtitle2" color="textSecondary" style={{ marginBottom: 8 }}>Bank Account Details</Typography>
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Bank"
                                                value={quotationData.company?.bank?.name || ''}
                                                onChange={(e) => handleBankChange('name', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Account Name"
                                                value={quotationData.company?.bank?.accountName || ''}
                                                onChange={(e) => handleBankChange('accountName', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Account No."
                                                value={quotationData.company?.bank?.accountNumber || ''}
                                                onChange={(e) => handleBankChange('accountNumber', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="IFSC"
                                                value={quotationData.company?.bank?.ifsc || ''}
                                                onChange={(e) => handleBankChange('ifsc', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                    </Grid>
                                ) : (
                                    <>
                                        <Typography variant="body1" style={{ fontWeight: 'bold' }}>
                                            {quotationData.company.name}
                                        </Typography>
                                        <Typography variant="body2">{quotationData.company.address}</Typography>
                                        <Typography variant="body2">Phone: {quotationData.company.phone}</Typography>
                                        <Typography variant="body2">Email: {quotationData.company.email}</Typography>
                                        <Typography variant="body2">GST: {quotationData.company.gst}</Typography>
                                        <Box mt={1}>
                                            <Typography variant="subtitle2" color="textSecondary">Bank Account Details</Typography>
                                            <Typography variant="body2">Bank: {quotationData.company?.bank?.name || '-'}</Typography>
                                            <Typography variant="body2">Account Name: {quotationData.company?.bank?.accountName || '-'}</Typography>
                                            <Typography variant="body2">Account No.: {quotationData.company?.bank?.accountNumber || '-'}</Typography>
                                            <Typography variant="body2">IFSC: {quotationData.company?.bank?.ifsc || '-'}</Typography>
                                        </Box>
                                    </>
                                )}
                            </div>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <div className={classes.customerInfo}>
                                <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 8 }}>
                                    TO:
                                </Typography>
                                {isEditing ? (
                                    <Grid container spacing={1}>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Customer Name"
                                                value={quotationData.customer.name}
                                                onChange={(e) => handleFieldChange('customer', 'name', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={12}>
                                            <TextField
                                                fullWidth
                                                label="Address"
                                                multiline
                                                rows={2}
                                                value={quotationData.customer.address}
                                                onChange={(e) => handleFieldChange('customer', 'address', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Phone"
                                                value={quotationData.customer.phone}
                                                onChange={(e) => handleFieldChange('customer', 'phone', e.target.value)}
                                                className={classes.editableField}
                                                style={{ marginBottom: 8 }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Email"
                                                value={quotationData.customer.email}
                                                onChange={(e) => handleFieldChange('customer', 'email', e.target.value)}
                                                className={classes.editableField}
                                            />
                                        </Grid>
                                    </Grid>
                                ) : (
                                    <>
                                        <Typography variant="body1" style={{ fontWeight: 'bold' }}>
                                            {quotationData.customer.name}
                                        </Typography>
                                        <Typography variant="body2">{quotationData.customer.address}</Typography>
                                        <Typography variant="body2">Phone: {quotationData.customer.phone}</Typography>
                                        <Typography variant="body2">Email: {quotationData.customer.email}</Typography>
                                    </>
                                )}
                            </div>
                        </Grid>
                    </Grid>

                    {/* Edit/Save Button */}
                    <Box display="flex" justifyContent="flex-end" mb={2}>
                        {isEditing ? (
                            <>
                                <Button
                                    variant="contained"
                                    color="primary"
                                    startIcon={<SaveIcon />}
                                    onClick={handleSave}
                                    style={{ marginRight: 8 }}
                                >
                                    Save
                                </Button>
                                <Button
                                    variant="outlined"
                                    startIcon={<CancelIcon />}
                                    onClick={() => setIsEditing(false)}
                                >
                                    Cancel
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="outlined"
                                startIcon={<EditIcon />}
                                onClick={() => setIsEditing(true)}
                            >
                                Edit Quotation
                            </Button>
                        )}
                    </Box>

                    {/* Quotation Details */}
                    <Grid container spacing={2} style={{ marginBottom: 24 }}>
                        <Grid item xs={6} md={3}>
                            <Typography variant="body2" color="textSecondary">Quotation No:</Typography>
                            {isEditing ? (
                                <TextField
                                    value={quotationData.quotationNo}
                                    onChange={(e) => handleFieldChange(null, 'quotationNo', e.target.value)}
                                    className={classes.editableField}
                                    fullWidth
                                />
                            ) : (
                                <Typography variant="body1" style={{ fontWeight: 'bold' }}>
                                    {quotationData.quotationNo}
                                </Typography>
                            )}
                        </Grid>
                        <Grid item xs={6} md={3}>
                            <Typography variant="body2" color="textSecondary">Date:</Typography>
                            {isEditing ? (
                                <TextField
                                    type="date"
                                    value={quotationData.date}
                                    onChange={(e) => handleFieldChange(null, 'date', e.target.value)}
                                    className={classes.editableField}
                                    fullWidth
                                />
                            ) : (
                                <Typography variant="body1" style={{ fontWeight: 'bold' }}>
                                    {new Date(quotationData.date).toLocaleDateString('en-IN')}
                                </Typography>
                            )}
                        </Grid>
                        <Grid item xs={6} md={3}>
                            <Typography variant="body2" color="textSecondary">Valid Till:</Typography>
                            {isEditing ? (
                                <TextField
                                    type="date"
                                    value={quotationData.validTill}
                                    onChange={(e) => handleFieldChange(null, 'validTill', e.target.value)}
                                    className={classes.editableField}
                                    fullWidth
                                />
                            ) : (
                                <Typography variant="body1" style={{ fontWeight: 'bold' }}>
                                    {new Date(quotationData.validTill).toLocaleDateString('en-IN')}
                                </Typography>
                            )}
                        </Grid>
                        <Grid item xs={6} md={3}>
                            <Typography variant="body2" color="textSecondary">System Capacity:</Typography>
                            {isEditing ? (
                                <TextField
                                    value={quotationData.system.capacity}
                                    onChange={(e) => handleFieldChange('system', 'capacity', e.target.value)}
                                    className={classes.editableField}
                                    fullWidth
                                />
                            ) : (
                                <Typography variant="body1" style={{ fontWeight: 'bold', color: '#4caf50' }}>
                                    {quotationData.system.capacity}
                                </Typography>
                            )}
                        </Grid>
                    </Grid>

                    {/* System Specifications */}
                    <div className={classes.systemSpecs}>
                        <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                            System Specifications
                        </Typography>
                        <Grid container spacing={2}>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Panel Type:</Typography>
                                {isEditing ? (
                                    <TextField
                                        value={quotationData.system.panelType}
                                        onChange={(e) => handleFieldChange('system', 'panelType', e.target.value)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1">{quotationData.system.panelType}</Typography>
                                )}
                            </Grid>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Panel Wattage:</Typography>
                                {isEditing ? (
                                    <TextField
                                        value={quotationData.system.panelWattage}
                                        onChange={(e) => handleFieldChange('system', 'panelWattage', e.target.value)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1">{quotationData.system.panelWattage}</Typography>
                                )}
                            </Grid>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Number of Panels:</Typography>
                                {isEditing ? (
                                    <TextField
                                        type="number"
                                        value={quotationData.system.numberOfPanels}
                                        onChange={(e) => handleFieldChange('system', 'numberOfPanels', parseInt(e.target.value) || 0)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1">{quotationData.system.numberOfPanels}</Typography>
                                )}
                            </Grid>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Inverter:</Typography>
                                {isEditing ? (
                                    <TextField
                                        value={quotationData.system.inverterType}
                                        onChange={(e) => handleFieldChange('system', 'inverterType', e.target.value)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1">{quotationData.system.inverterType}</Typography>
                                )}
                            </Grid>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Roof Area Required:</Typography>
                                {isEditing ? (
                                    <TextField
                                        value={quotationData.system.roofArea}
                                        onChange={(e) => handleFieldChange('system', 'roofArea', e.target.value)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1">{quotationData.system.roofArea}</Typography>
                                )}
                            </Grid>
                            <Grid item xs={6} md={3}>
                                <Typography variant="body2" color="textSecondary">Est. Generation:</Typography>
                                {isEditing ? (
                                    <TextField
                                        value={quotationData.system.estimatedGeneration}
                                        onChange={(e) => handleFieldChange('system', 'estimatedGeneration', e.target.value)}
                                        className={classes.editableField}
                                        fullWidth
                                    />
                                ) : (
                                    <Typography variant="body1" style={{ color: '#4caf50', fontWeight: 'bold' }}>
                                        {quotationData.system.estimatedGeneration}
                                    </Typography>
                                )}
                            </Grid>
                        </Grid>
                    </div>

                    {/* Equipment Table */}
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="h6" style={{ fontWeight: 'bold' }}>
                            Equipment & Materials
                        </Typography>
                        {isEditing && (
                            <Button
                                variant="outlined"
                                size="small"
                                startIcon={<AddIcon />}
                                onClick={addEquipmentItem}
                                className={classes.addItemButton}
                            >
                                Add Item
                            </Button>
                        )}
                    </Box>
                    <TableContainer style={{ marginBottom: 16 }}>
                        <Table>
                            <TableHead>
                                <TableRow style={{ backgroundColor: '#f5f5f5' }}>
                                    <TableCell><strong>Item Description</strong></TableCell>
                                    <TableCell><strong>HSN/SAC</strong></TableCell>
                                    <TableCell align="center"><strong>Qty (Unit)</strong></TableCell>
                                    <TableCell align="right"><strong>Rate (₹)</strong></TableCell>
                                    <TableCell align="right"><strong>GST</strong></TableCell>
                                    <TableCell align="right"><strong>Amount (₹)</strong></TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {quotationData.equipment.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>
                                            {isEditing ? (
                                                <TextField
                                                    value={item.item}
                                                    onChange={(e) => handleFieldChange('equipment', 'item', e.target.value, index)}
                                                    className={classes.editableField}
                                                    fullWidth
                                                />
                                            ) : (
                                                item.item
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {isEditing ? (
                                                <TextField
                                                    value={item.hsn || ''}
                                                    onChange={(e) => handleFieldChange('equipment', 'hsn', e.target.value, index)}
                                                    className={classes.editableField}
                                                    fullWidth
                                                />
                                            ) : (
                                                item.hsn || ''
                                            )}
                                        </TableCell>
                                        <TableCell align="center">
                                            {isEditing ? (
                                                <Box display="flex" alignItems="center" justifyContent="center" gridGap={6}>
                                                    <TextField
                                                        type="number"
                                                        value={Number(item.quantity) || 0}
                                                        onChange={(e) => handleFieldChange('equipment', 'quantity', (Number.isFinite(parseInt(e.target.value)) ? Math.max(0, parseInt(e.target.value)) : 0), index)}
                                                        inputProps={{ min: 0, step: 1, inputMode: 'numeric', pattern: '[0-9]*' }}
                                                        className={classes.editableField}
                                                        style={{ width: '70px' }}
                                                    />
                                                    <TextField
                                                        value={item.unit || 'pcs'}
                                                        onChange={(e) => handleFieldChange('equipment', 'unit', e.target.value, index)}
                                                        className={classes.editableField}
                                                        style={{ width: '70px' }}
                                                    />
                                                </Box>
                                            ) : (
                                                <span>{item.quantity} {item.unit || 'pcs'}</span>
                                            )}
                                        </TableCell>
                                        <TableCell align="right">
                                            {isEditing ? (
                                                <TextField
                                                    type="number"
                                                    value={Number(item.rate) || 0}
                                                    onChange={(e) => {
                                                        const raw = e.target.value
                                                        const val = Number.isFinite(parseFloat(raw)) ? Math.max(0, parseInt(raw)) : 0
                                                        handleFieldChange('equipment', 'rate', val, index)
                                                    }}
                                                    inputProps={{ min: 0, step: 1, inputMode: 'numeric', pattern: '[0-9]*' }}
                                                    className={classes.editableField}
                                                    style={{ width: '100px' }}
                                                />
                                            ) : (
                                                item.rate.toLocaleString()
                                            )}
                                        </TableCell>
                                        <TableCell align="right">
                                            {isEditing ? (
                                                <Box display="flex" alignItems="center" justifyContent="flex-end" gridGap={6}>
                                                    <TextField
                                                        type="number"
                                                        value={Number(item?.gst?.rate ?? (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0)))}
                                                        onChange={(e) => {
                                                            const raw = e.target.value
                                                            const val = Number.isFinite(parseFloat(raw)) ? Math.max(0, parseFloat(raw)) : 0
                                                            setQuotationData(prev => {
                                                                const arr = [...prev.equipment]
                                                                const obj = { ...(arr[index]||{}) }
                                                                obj.gst = { ...(obj.gst||{}), rate: val }
                                                                arr[index] = obj
                                                                return { ...prev, equipment: arr }
                                                            })
                                                        }}
                                                        inputProps={{ min: 0, step: 0.5 }}
                                                        className={classes.editableField}
                                                        style={{ width: '70px' }}
                                                    />
                                                    <span style={{ marginLeft: 6, color: '#666' }}>
                                                        {(() => { const amt = (item.amount || ((item.quantity||0)*(item.rate||0))); const pct = (item?.gst?.rate != null) ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0)); const gstAmt = (amt * pct)/100; return `₹${gstAmt.toLocaleString()} (${pct}%)`; })()}
                                                    </span>
                                                </Box>
                                            ) : (
                                                <>
                                                    {(() => { const amt = (item.amount || ((item.quantity||0)*(item.rate||0))); const pct = (item?.gst?.rate != null) ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0)); const gstAmt = (amt * pct)/100; return `₹${gstAmt.toLocaleString()} (${pct}%)`; })()}
                                                </>
                                            )}
                                        </TableCell>
                                        <TableCell align="right">
                                            <Box display="flex" alignItems="center" justifyContent="flex-end">
                                                <span>
                                                    {(() => {
                                                        const baseAmt = item.amount || ((item.quantity || 0) * (item.rate || 0))
                                                        const pct = (item?.gst?.rate != null) ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0))
                                                        const gstAmt = (baseAmt * pct) / 100
                                                        return (baseAmt + gstAmt).toLocaleString()
                                                    })()}
                                                </span>
                                                {isEditing && (
                                                    <IconButton
                                                        size="small"
                                                        onClick={() => removeEquipmentItem(index)}
                                                        style={{ marginLeft: 8 }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                )}
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                <TableRow>
                                    <TableCell colSpan={5} style={{ fontWeight: 'bold' }}>
                                        Equipment Subtotal
                                    </TableCell>
                                    <TableCell align="right" style={{ fontWeight: 'bold' }}>
                                        ₹{equipmentTotal.toLocaleString()}
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </TableContainer>

                  

                    {/* Total Section */}
                    <div className={classes.totalSection}>
                        <Grid container spacing={2}>
                            <Grid item xs={8}>
                                <Typography variant="h6">Sub Total:</Typography>
                                {gstRows.map((row, idx) => (
                                    <React.Fragment key={idx}>
                                        <Typography variant="h6">CGST@{row.rate/2}%:</Typography>
                                        <Typography variant="h6">SGST@{row.rate/2}%:</Typography>
                                    </React.Fragment>
                                ))}
                                <Typography variant="h6" style={{ fontWeight: 'bold' }}>Total GST:</Typography>
                                <Typography variant="h5" style={{ fontWeight: 'bold' }}>Grand Total:</Typography>
                            </Grid>
                            <Grid item xs={4} style={{ textAlign: 'right' }}>
                                <Typography variant="h6">₹{subtotal.toLocaleString()}</Typography>
                                {gstRows.map((row, idx) => (
                                    <React.Fragment key={idx}>
                                        <Typography variant="h6">₹{row.cgst.toLocaleString()}</Typography>
                                        <Typography variant="h6">₹{row.sgst.toLocaleString()}</Typography>
                                    </React.Fragment>
                                ))}
                                <Typography variant="h6" style={{ fontWeight: 'bold' }}>₹{totalGst.toLocaleString()}</Typography>
                                <Typography variant="h5" style={{ fontWeight: 'bold', color: '#4caf50' }}>
                                    ₹{subtotal.toLocaleString()}
                                </Typography>
                            </Grid>
                        </Grid>
                    </div>

                    {/* Terms & Conditions */}
                    <Box mt={4}>
                        <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 16 }}>
                            Terms & Conditions
                        </Typography>
                        {quotationData.terms.map((term, index) => (
                            <Typography key={index} variant="body2" style={{ marginBottom: 8 }}>
                                • {term}
                            </Typography>
                        ))}
                    </Box>

                    {/* Signature Section */}
                    <Box mt={4}>
                        <Grid container spacing={4}>
                            <Grid item xs={6}>
                                <Typography variant="body2" color="textSecondary">Customer Signature</Typography>
                                <div style={{ height: 60, borderBottom: '1px solid #ccc', marginTop: 20 }}></div>
                                <Typography variant="body2" style={{ marginTop: 8 }}>
                                    {quotationData.customer.name}
                                </Typography>
                            </Grid>
                            <Grid item xs={6} style={{ textAlign: 'right' }}>
                                <Typography variant="body2" color="textSecondary">Authorized Signatory</Typography>
                                <div style={{ height: 60, borderBottom: '1px solid #ccc', marginTop: 20 }}></div>
                                <Typography variant="body2" style={{ marginTop: 8 }}>
                                    {quotationData.company.name}
                                </Typography>
                            </Grid>
                        </Grid>
                    </Box>

                    {/* Action Buttons */}
                    <div className={classes.actionButtons}>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<DownloadIcon />}
                            onClick={handleDownloadPDF}
                        >
                            Download PDF
                        </Button>
                        <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<EmailIcon />}
                            onClick={() => {
                                setEmailData({
                                    to: quotationData?.customer?.email || '',
                                    subject: `Quotation - ${quotationData?.quotationNo || 'SQ-001'}`,
                                    message: `Dear ${quotationData?.customer?.name || 'Customer'},\n\nPlease find attached your solar installation quotation.\n\nBest regards,\n${quotationData?.company?.name || 'SolarTech Solutions'}`
                                })
                                setEmailDialog(true)
                            }}
                        >
                            Email to Customer
                        </Button>
                        <Button
                            variant="outlined"
                            style={{ color: '#25D366', borderColor: '#25D366' }}
                            startIcon={<WhatsAppIcon />}
                            onClick={() => {
                                setWhatsappData({
                                    to: quotationData?.customer?.phone || ''
                                })
                                setWhatsappDialog(true)
                            }}
                        >
                            Send via WhatsApp
                        </Button>
                        <Button
                            variant="outlined"
                            startIcon={<PrintIcon />}
                        >
                            Print
                        </Button>
                        <Button
                            variant="contained"
                            color="secondary"
                            onClick={() => {
                                const quotationText = `Quotation: ${quotationData?.quotationNo || 'SQ-001'}\nTotal: ₹${grandTotal.toLocaleString()}`
                                navigator.clipboard.writeText(quotationText)
                                setSnackbar({
                                    open: true,
                                    message: 'Quotation details copied to clipboard!',
                                    severity: 'success'
                                })
                            }}
                        >
                            Copy Details
                        </Button>
                    </div>
                </Paper>

                {/* Email Dialog */}
                <Dialog open={emailDialog} onClose={() => setEmailDialog(false)} maxWidth="sm" fullWidth>
                    <DialogTitle>Send Quotation via Email</DialogTitle>
                    <DialogContent>
                        <TextField
                            autoFocus
                            margin="dense"
                            label="To Email"
                            type="email"
                            fullWidth
                            variant="outlined"
                            value={emailData?.to || ''}
                            onChange={(e) => {
                                if (e && e.target) {
                                    setEmailData(prev => prev ? { ...prev, to: e.target.value } : { to: e.target.value, subject: '', message: '' })
                                }
                            }}
                            style={{ marginBottom: 16 }}
                        />
                        <TextField
                            margin="dense"
                            label="Subject"
                            fullWidth
                            variant="outlined"
                            value={emailData?.subject || ''}
                            onChange={(e) => {
                                if (e && e.target) {
                                    setEmailData(prev => prev ? { ...prev, subject: e.target.value } : { to: '', subject: e.target.value, message: '' })
                                }
                            }}
                            style={{ marginBottom: 16 }}
                        />
                        <TextField
                            margin="dense"
                            label="Message"
                            multiline
                            rows={4}
                            fullWidth
                            variant="outlined"
                            value={emailData?.message || ''}
                            onChange={(e) => {
                                if (e && e.target) {
                                    setEmailData(prev => prev ? { ...prev, message: e.target.value } : { to: '', subject: '', message: e.target.value })
                                }
                            }}
                        />
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setEmailDialog(false)}>Cancel</Button>
                        <Button onClick={handleEmailSend} variant="contained" color="primary">
                            Send Email
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* WhatsApp Dialog */}
                <Dialog open={whatsappDialog} onClose={() => setWhatsappDialog(false)} maxWidth="sm" fullWidth>
                    <DialogTitle>Send Quotation via WhatsApp</DialogTitle>
                    <DialogContent>
                        <TextField
                            autoFocus
                            margin="dense"
                            label="WhatsApp Number (with country code)"
                            type="tel"
                            fullWidth
                            variant="outlined"
                            placeholder="+919876543210"
                            value={whatsappData?.to || ''}
                            onChange={(e) => {
                                if (e && e.target) {
                                    setWhatsappData(prev => prev ? { ...prev, to: e.target.value } : { to: e.target.value })
                                }
                            }}
                            helperText="Include country code (e.g., +91 for India)"
                            style={{ marginBottom: 16 }}
                        />
                        <Typography variant="body2" color="textSecondary" style={{ marginTop: 16 }}>
                            📱 The quotation PDF will be sent via WhatsApp with a professional message including pricing summary.
                        </Typography>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setWhatsappDialog(false)}>Cancel</Button>
                        <Button 
                            onClick={handleWhatsAppSend} 
                            variant="contained" 
                            style={{ backgroundColor: '#25D366', color: 'white' }}
                        >
                            Send WhatsApp
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Snackbar for notifications */}
                <Snackbar
                    open={snackbar.open}
                    autoHideDuration={6000}
                    onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
                    message={snackbar.message}
                />
            </Container>
        </div>
    )
}

export default SolarQuotation
