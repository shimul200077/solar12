import React, { useEffect, useState } from 'react'
import { useHistory, useLocation } from 'react-router-dom'
import api from '../../utils/api'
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
  Cancel as CancelIcon
} from '@material-ui/icons'
import { makeStyles } from '@material-ui/core/styles'

const useStyles = makeStyles((theme) => ({
  root: { padding: theme.spacing(3), backgroundColor: '#f5f5f5', minHeight: '100vh' },
  paper: { padding: theme.spacing(4), backgroundColor: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' },
  header: { textAlign: 'center', marginBottom: theme.spacing(4), padding: theme.spacing(2), background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', borderRadius: theme.spacing(1) },
  section: { marginBottom: theme.spacing(3) },
  systemSpecs: { backgroundColor: '#f8f9fa', padding: theme.spacing(2), borderRadius: theme.spacing(1), marginTop: theme.spacing(2) },
  totalSection: { backgroundColor: '#e3f2fd', padding: theme.spacing(2), borderRadius: theme.spacing(1), marginTop: theme.spacing(2) },
  actionButtons: { marginTop: theme.spacing(3), display: 'flex', gap: theme.spacing(1), justifyContent: 'center' },
  editableField: { '& .MuiInputBase-input': { padding: '4px 8px', fontSize: '0.875rem' } }
}))

export default function SolarInvoice() {
  const classes = useStyles()
  const history = useHistory()
  const location = useLocation()
  const [isEditing, setIsEditing] = useState(false)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })
  const [savedInvoiceId, setSavedInvoiceId] = useState(null)

  const [invoice, setInvoice] = useState({
    invoiceNumber: 'INV-2025-001',
    date: new Date().toISOString().split('T')[0],
    company: {
      name: 'Adroit Solar Solutions',
      address: '53-Residency Garden, Bareilly-243122',
      phone: '+91 9653535555',
      email: 'adroitsolarsolutions@gmail.com',
      gst: '09ABZPG6099F3ZT'
    },
    customer: { name: '', address: '', phone: '+91', email: '' },
    items: [
      { description: 'Solar Panels (540W Mono)', hsn: '85414011', quantity: 10, unit: 'pcs', rate: 15000, amount: 150000, gst: { rate: 18 } },
      { description: 'String Inverter (5kW)', hsn: '85044090', quantity: 1, unit: 'unit', rate: 45000, amount: 45000, gst: { rate: 18 } }
    ],
    terms: 'Payment terms: 100% before dispatch. Warranty as per OEM.'
  })

  // Bank details (for Pay To)
  const [bankDetails, setBankDetails] = useState({
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountHolderName: ''
  })

  // derived totals
  const subtotal = invoice.items.reduce((s, it) => s + (Number(it.amount) || (Number(it.quantity||0)*Number(it.rate||0))), 0)
  const totalGst = invoice.items.reduce((s, it) => {
    const amt = Number(it.amount) || (Number(it.quantity||0)*Number(it.rate||0))
    const pct = it?.gst?.rate != null ? Number(it.gst.rate) : 0
    return s + (amt * pct) / 100
  }, 0)
  // Slab-wise breakdown for display
  const gstBreakdownMap = new Map()
  invoice.items.forEach(it => {
    const amt = Number(it.amount) || (Number(it.quantity||0)*Number(it.rate||0))
    const pct = it?.gst?.rate != null ? Number(it.gst.rate) : 0
    if (!pct) return
    const gstAmt = (amt * pct) / 100
    const half = gstAmt / 2
    const prev = gstBreakdownMap.get(pct) || { cgst: 0, sgst: 0 }
    prev.cgst += half; prev.sgst += half
    gstBreakdownMap.set(pct, prev)
  })
  const grandTotal = subtotal + totalGst
  const displayGrand = subtotal // Pricing Summary GRAND TOTAL and Net Payable should match Sub Total

  // Amount in words (Indian numbering)
  const numberToWordsIndian = (num) => {
    try {
      num = Math.round(Number(num) || 0)
      if (num === 0) return 'Zero Rupees Only'
      const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
      const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
      const units = [
        { div: 10000000, name: 'Crore' },
        { div: 100000, name: 'Lakh' },
        { div: 1000, name: 'Thousand' },
        { div: 100, name: 'Hundred' }
      ]
      const two = (n) => n < 20 ? a[n] : b[Math.floor(n/10)] + (n%10 ? ' ' + a[n%10] : '')
      let n = num
      let words = ''
      for (const u of units) {
        if (n >= u.div) {
          const d = Math.floor(n / u.div)
          words += (words ? ' ' : '') + (d >= 100 ? (a[Math.floor(d/100)] + ' Hundred ' + two(d%100)) : two(d)) + ' ' + u.name
          n = n % u.div
        }
      }
      if (n > 0) words += (words ? ' ' : '') + two(n)
      return words.trim() + ' Rupees Only'
    } catch { return 'Rupees Only' }
  }
  const amountInWords = numberToWordsIndian(displayGrand)

  const handleField = (section, field, value, index = null) => {
    setInvoice(prev => {
      if (index !== null) {
        const arr = [...prev[section]]
        arr[index] = { ...arr[index], [field]: value }
        if (section === 'items' && (field === 'quantity' || field === 'rate')) {
          const q = Number(arr[index].quantity)||0; const r = Number(arr[index].rate)||0
          arr[index].amount = q * r
        }
        return { ...prev, [section]: arr }
      }
      if (section && typeof prev[section] === 'object' && !Array.isArray(prev[section])) {
        return { ...prev, [section]: { ...prev[section], [field]: value } }
      }
      return { ...prev, [field]: value }
    })
  }

  const addItem = () => setInvoice(prev => ({ ...prev, items: [...prev.items, { description: 'New Item', hsn: '', quantity: 1, unit: 'pcs', rate: 0, amount: 0, gst: { rate: 0 } }] }))
  const removeItem = (i) => setInvoice(prev => ({ ...prev, items: prev.items.filter((_, idx) => idx !== i) }))

  // Load existing invoice if opened with ?id=<invoiceId>
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const id = params.get('id')
    const editFlag = params.get('edit')
    if (!id) return
    ;(async () => {
      try {
        const resp = await api.get(`/api/invoices/${id}`)
        const data = resp?.data?.data || resp?.data
        if (!data) return
        setSavedInvoiceId(id)
        // Auto-enable edit mode if requested
        if (editFlag === '1' || editFlag === 'true') setIsEditing(true)
        // Map API invoice into our UI state
        const mapped = {
          invoiceNumber: data.invoiceNumber || invoice.invoiceNumber,
          date: data.date ? new Date(data.date).toISOString().split('T')[0] : invoice.date,
          customer: {
            name: data.client?.name || data.clientName || '',
            address: data.client?.address || data.clientAddress || '',
            phone: data.client?.phone || data.clientPhone || '+91',
            email: data.client?.email || data.clientEmail || ''
          },
          items: (data.items || []).map(it => ({
            description: it.description,
            hsn: it.hsn || '',
            quantity: Number(it.quantity) || 0,
            unit: it.unit || 'pcs',
            rate: Number(it.rate) || 0,
            amount: Number(it.amount) || (Number(it.quantity||0) * Number(it.rate||0)),
            gst: { rate: it?.gst != null ? Number(it.gst) : (it?.gst?.rate != null ? Number(it.gst.rate) : 0) }
          })),
          terms: data.terms || data.notes || ''
        }
        setInvoice(prev => ({ ...prev, ...mapped }))
        if (data.bankDetails) {
          setBankDetails({
            bankName: data.bankDetails.bankName || '',
            accountNumber: data.bankDetails.accountNumber || '',
            ifscCode: data.bankDetails.ifscCode || '',
            accountHolderName: data.bankDetails.accountHolderName || ''
          })
        }
      } catch (e) {
        console.error('Failed to load invoice', e)
        setSnackbar({ open: true, message: 'Failed to load invoice for edit', severity: 'error' })
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Build a legacy-compatible payload understood by POST /api/invoices
  const buildInvoicePayload = () => {
    // Include full item structure so HSN/Unit/GST persist in DB even in legacy create path
    const legacyItems = invoice.items?.map(it => ({
      description: it.description,
      hsn: it.hsn || '',
      quantity: Number(it.quantity) || 0,
      rate: Number(it.rate) || 0,
      unit: it.unit || 'pcs',
      gst: it?.gst?.rate != null ? Number(it.gst.rate) : 0,
      amount: Number(it.amount) || ((Number(it.quantity)||0)*(Number(it.rate)||0))
    })) || []
    return {
      // legacy simple format handled by backend createInvoice()
      name: invoice.customer?.name || 'Unknown Customer',
      email: invoice.customer?.email || '',
      phone: invoice.customer?.phone || '',
      address: invoice.customer?.address || '',
      subTotal: Math.round(subtotal),
      total: Math.round(displayGrand),
      taxRate: 0,
      currency: 'INR',
      notes: invoice.terms || '',
      dueDate: invoice.date,
      items: legacyItems,
      // Optional extras
      bankDetails
    }
  }

  const saveToDatabase = async () => {
    try {
      const payload = buildInvoicePayload()
      let resp
      if (savedInvoiceId) {
        // Update existing
        // Build items in server schema format so GST and HSN/Unit are preserved
        const fullItems = (invoice.items || []).map(it => ({
          description: it.description,
          hsn: it.hsn || '',
          quantity: Number(it.quantity) || 0,
          rate: Number(it.rate) || 0,
          unit: it.unit || 'pcs',
          amount: Number(it.amount) || ((Number(it.quantity)||0)*(Number(it.rate)||0)),
          gst: it?.gst?.rate != null ? Number(it.gst.rate) : 0
        }))

        resp = await api.put(`/api/invoices/${savedInvoiceId}` , {
          // items and totals
          items: fullItems,
          subtotal: payload.subTotal,
          total: payload.total,
          // dates and notes/terms
          date: invoice.date,
          dueDate: payload.dueDate,
          notes: payload.notes,
          terms: invoice.terms,
          // legacy flat customer fields so edit values persist
          clientName: invoice.customer?.name || '',
          clientEmail: invoice.customer?.email || '',
          clientPhone: invoice.customer?.phone || '',
          clientAddress: invoice.customer?.address || '',
          // bank details
          bankDetails
        })
      } else {
        // Create new
        resp = await api.post('/api/invoices', payload)
      }
      const created = resp?.data?.data
      if (created?._id) setSavedInvoiceId(created._id)
      setSnackbar({ open: true, message: 'Invoice saved', severity: 'success' })
      return created
    } catch (e) {
      console.error('Save invoice failed', e)
      const msg = e?.response?.data?.message || e?.message || 'Failed to save invoice'
      setSnackbar({ open: true, message: msg, severity: 'error' })
      // Re-throw so caller can decide; but ensureSavedBeforeAction will swallow
      throw e
    }
  }

  const ensureSavedBeforeAction = async () => {
    // If not saved yet, save it
    if (!savedInvoiceId) {
      try {
        const created = await saveToDatabase()
        return created
      } catch (err) {
        console.warn('Proceeding without saving due to error:', err?.response?.data || err?.message)
        return null
      }
    }
    return { _id: savedInvoiceId }
  }

  const downloadPDF = async () => {
    try {
      // Auto-save so it appears in All Invoices
      await ensureSavedBeforeAction()
      const payload = { invoiceData: { ...invoice, bankDetails } }
      const resp = await api.post('/api/invoice-pdf/generate-pdf', payload, { responseType: 'blob' })
      const blob = new Blob([resp.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${invoice.invoiceNumber}.pdf`
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
      setSnackbar({ open: true, message: 'PDF downloaded', severity: 'success' })
    } catch (e) {
      console.error(e)
      setSnackbar({ open: true, message: 'Failed to download PDF', severity: 'error' })
    }
  }

  // Print using server-generated PDF so printed output matches the downloaded file exactly
  const printPDF = async () => {
    try {
      const payload = { invoiceData: { ...invoice, bankDetails } }
      const resp = await api.post('/api/invoice-pdf/generate-pdf', payload, { responseType: 'blob' })
      const blob = new Blob([resp.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const win = window.open(url, '_blank')
      if (win && win.focus) {
        // Let viewer load then trigger print
        setTimeout(() => win.print?.(), 500)
      } else {
        // Fallback if popup blocked
        const a = document.createElement('a')
        a.href = url
        a.target = '_blank'
        document.body.appendChild(a)
        a.click()
        a.remove()
      }
    } catch (e) {
      console.error(e)
      setSnackbar({ open: true, message: 'Failed to open PDF for printing', severity: 'error' })
    }
  }

  const saveInvoice = async () => {
    try {
      await saveToDatabase()
      setIsEditing(false)
      history.push('/invoices')
    } catch {
      // error toast already shown
    }
  }

  return (
    <div className={classes.root}>
      <Container maxWidth="lg">
        <Paper className={classes.paper}>
          {/* Top Right: View All Invoices Button */}
          <Box display="flex" justifyContent="flex-end" mb={1}>
            <Button variant="outlined" onClick={()=>history.push('/invoices')}>View All Invoices</Button>
          </Box>
          {/* Header */}
          <div className={classes.header}>
            <Typography variant="h3" style={{ fontWeight: 'bold', marginBottom: 8 }}>INVOICE</Typography>
            <Typography variant="h6">Clean Energy Solutions for Your Home</Typography>
          </div>

          {/* Company & Customer Info */}
          <Grid container spacing={4} className={classes.section}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 8 }}>FROM:</Typography>
              {isEditing ? (
                <Grid container spacing={1}>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Company Name" value={invoice.company.name} onChange={(e)=>handleField('company','name',e.target.value)} className={classes.editableField} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Address" multiline rows={2} value={invoice.company.address} onChange={(e)=>handleField('company','address',e.target.value)} className={classes.editableField} />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth label="Phone" value={invoice.company.phone} onChange={(e)=>handleField('company','phone',e.target.value)} className={classes.editableField} />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth label="GSTIN" value={invoice.company.gst} onChange={(e)=>handleField('company','gst',e.target.value)} className={classes.editableField} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Email" value={invoice.company.email} onChange={(e)=>handleField('company','email',e.target.value)} className={classes.editableField} />
                  </Grid>
                </Grid>
              ) : (
                <>
                  <Typography variant="body1" style={{ fontWeight: 'bold' }}>{invoice.company.name}</Typography>
                  <Typography variant="body2">{invoice.company.address}</Typography>
                  <Typography variant="body2">Phone: {invoice.company.phone}</Typography>
                  <Typography variant="body2">Email: {invoice.company.email}</Typography>
                  <Typography variant="body2">GST: {invoice.company.gst}</Typography>
                </>
              )}
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" style={{ fontWeight: 'bold', marginBottom: 8 }}>TO:</Typography>
              {isEditing ? (
                <Grid container spacing={1}>
                  <Grid item xs={12}><TextField fullWidth label="Customer Name" value={invoice.customer.name} onChange={(e)=>handleField('customer','name',e.target.value)} className={classes.editableField} /></Grid>
                  <Grid item xs={12}><TextField fullWidth label="Address" multiline rows={2} value={invoice.customer.address} onChange={(e)=>handleField('customer','address',e.target.value)} className={classes.editableField} /></Grid>
                  <Grid item xs={6}><TextField fullWidth label="Phone" value={invoice.customer.phone} onChange={(e)=>handleField('customer','phone',e.target.value)} className={classes.editableField} /></Grid>
                  <Grid item xs={6}><TextField fullWidth label="Email" value={invoice.customer.email} onChange={(e)=>handleField('customer','email',e.target.value)} className={classes.editableField} /></Grid>
                </Grid>
              ) : (
                <>
                  <Typography variant="body1" style={{ fontWeight: 'bold' }}>{invoice.customer.name}</Typography>
                  <Typography variant="body2">{invoice.customer.address}</Typography>
                  <Typography variant="body2">Phone: {invoice.customer.phone}</Typography>
                  <Typography variant="body2">Email: {invoice.customer.email}</Typography>
                </>
              )}
            </Grid>
          </Grid>

          {/* Edit/Save buttons */}
          <Box display="flex" justifyContent="flex-end" mb={2}>
            {isEditing ? (
              <>
                <Button variant="contained" color="primary" startIcon={<SaveIcon />} onClick={saveInvoice} style={{ marginRight: 8 }}>Save</Button>
                <Button variant="outlined" startIcon={<CancelIcon />} onClick={()=>setIsEditing(false)}>Cancel</Button>
              </>
            ) : (
              <Button variant="outlined" startIcon={<EditIcon />} onClick={()=>setIsEditing(true)}>Edit Invoice</Button>
            )}
          </Box>

          {/* Invoice Meta */}
          <Grid container spacing={2} className={classes.section}>
            <Grid item xs={12} md={4}>
              <TextField label="Invoice No" value={invoice.invoiceNumber} onChange={(e)=>handleField(null,'invoiceNumber',e.target.value)} fullWidth className={classes.editableField} disabled={!isEditing} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField type="date" label="Date" value={invoice.date} onChange={(e)=>handleField(null,'date',e.target.value)} fullWidth className={classes.editableField} disabled={!isEditing} InputLabelProps={{ shrink: true }} />
            </Grid>
          </Grid>

          {/* Items table */}
          <div className={classes.section}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
              <Typography variant="h6" style={{ fontWeight: 'bold' }}>Equipment & Materials</Typography>
              {isEditing && (
                <Button startIcon={<AddIcon />} onClick={addItem}>Add Item</Button>
              )}
            </Box>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Description</TableCell>
                    <TableCell>HSN/SAC</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell>Unit</TableCell>
                    <TableCell>Rate (₹)</TableCell>
                    <TableCell align="right">Amount (₹)</TableCell>
                    <TableCell>GST %</TableCell>
                    {isEditing && <TableCell />}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {invoice.items.map((it, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{isEditing ? <TextField value={it.description} onChange={(e)=>handleField('items','description',e.target.value,idx)} className={classes.editableField} /> : it.description}</TableCell>
                      <TableCell>{isEditing ? <TextField value={it.hsn} onChange={(e)=>handleField('items','hsn',e.target.value,idx)} className={classes.editableField} /> : it.hsn}</TableCell>
                      <TableCell>{isEditing ? <TextField type="number" value={it.quantity} onChange={(e)=>handleField('items','quantity',parseFloat(e.target.value)||0,idx)} className={classes.editableField} /> : it.quantity}</TableCell>
                      <TableCell>{isEditing ? <TextField value={it.unit} onChange={(e)=>handleField('items','unit',e.target.value,idx)} className={classes.editableField} /> : it.unit}</TableCell>
                      <TableCell>{isEditing ? <TextField type="number" value={it.rate} onChange={(e)=>handleField('items','rate',parseFloat(e.target.value)||0,idx)} className={classes.editableField} /> : it.rate}</TableCell>
                      <TableCell align="right">{(Number(it.amount) || (Number(it.quantity||0)*Number(it.rate||0))).toLocaleString()}</TableCell>
                      <TableCell>{isEditing ? <TextField type="number" value={it?.gst?.rate || 0} onChange={(e)=>handleField('items','gst',{ rate: parseFloat(e.target.value)||0 },idx)} className={classes.editableField} /> : (it?.gst?.rate || 0)}</TableCell>
                      {isEditing && (
                        <TableCell>
                          <IconButton onClick={()=>removeItem(idx)} title="Remove">
                            <DeleteIcon />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>

          {/* Pricing Summary (stacked) */}
          <div className={classes.totalSection}>
            <Typography variant="h6" style={{ color: '#1976d2', fontWeight: 'bold', marginBottom: 8 }}>Pricing Summary</Typography>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span>Sub Total:</span><span>₹{Math.round(subtotal).toLocaleString()}</span>
            </div>
            {Array.from(gstBreakdownMap.entries()).filter(([,vals])=> (vals.cgst+vals.sgst)>0).sort((a,b)=>a[0]-b[0]).map(([rate, vals]) => (
              <React.Fragment key={rate}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>CGST@{(rate/2).toFixed(0)}%:</span><span>₹{Math.round(vals.cgst).toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>SGST@{(rate/2).toFixed(0)}%:</span><span>₹{Math.round(vals.sgst).toLocaleString()}</span>
                </div>
              </React.Fragment>
            ))}
            {totalGst > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                <span>Total GST:</span><span>₹{Math.round(totalGst).toLocaleString()}</span>
              </div>
            )}
            <Divider style={{ margin: '6px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: 18 }}>
              <span>GRAND TOTAL:</span><span>₹{Math.round(displayGrand).toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, color: '#2e7d32', fontWeight: 600 }}>
              <span>Net Payable (Incl. GST):</span><span>₹{Math.round(displayGrand).toLocaleString()}</span>
            </div>
          </div>

          {/* Pay To + Amount in Words (stacked) */}
          <div className={classes.section}>
            <Paper variant="outlined" style={{ padding: 12, background: '#fffbe6', borderColor: '#ffe58f' }}>
              <Typography variant="subtitle1" style={{ color: '#856404', fontWeight: 'bold' }}>Pay To:</Typography>
              {isEditing ? (
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}><TextField fullWidth label="Bank Name" value={bankDetails.bankName} onChange={e=>setBankDetails({ ...bankDetails, bankName: e.target.value })} className={classes.editableField} /></Grid>
                  <Grid item xs={12} md={6}><TextField fullWidth label="Account Number" value={bankDetails.accountNumber} onChange={e=>setBankDetails({ ...bankDetails, accountNumber: e.target.value })} className={classes.editableField} /></Grid>
                  <Grid item xs={12} md={6}><TextField fullWidth label="IFSC Code" value={bankDetails.ifscCode} onChange={e=>setBankDetails({ ...bankDetails, ifscCode: e.target.value })} className={classes.editableField} /></Grid>
                  <Grid item xs={12} md={6}><TextField fullWidth label="Account Holder Name" value={bankDetails.accountHolderName} onChange={e=>setBankDetails({ ...bankDetails, accountHolderName: e.target.value })} className={classes.editableField} /></Grid>
                </Grid>
              ) : (
                <div style={{ fontSize: 14, lineHeight: 1.6 }}>
                  <div>Bank Name: {bankDetails.bankName || '_________________'}</div>
                  <div>Bank Account No: {bankDetails.accountNumber || '_________________'}</div>
                  <div>Bank IFSC: {bankDetails.ifscCode || '_________________'}</div>
                  <div>Account Holder: {bankDetails.accountHolderName || '_________________'}</div>
                </div>
              )}
              <div style={{ marginTop: 10, fontWeight: 'bold' }}>Invoice Amount in Words: {amountInWords}</div>
            </Paper>
          </div>

          {/* Terms */}
          <div className={classes.section}>
            <Typography variant="subtitle1" style={{ fontWeight: 'bold' }}>Terms & Conditions</Typography>
            {isEditing ? (
              <TextField multiline rows={4} value={invoice.terms} onChange={(e)=>handleField(null,'terms',e.target.value)} fullWidth className={classes.editableField} />
            ) : (
              <Typography variant="body2">{invoice.terms}</Typography>
            )}
          </div>

          {/* Signature & Stamp */}
          <div className={classes.section} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 8 }}>
            <div style={{ width: '45%' }}>
              <div style={{ borderTop: '1px solid #999', height: 1, marginTop: 30 }} />
              <div style={{ marginTop: 6, fontSize: 12, color: '#333' }}>Authorized Signatory</div>
            </div>
            <div style={{ width: '45%', textAlign: 'center' }}>
              <div style={{ border: '2px dashed #999', height: 80, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#777', fontSize: 12 }}>Stamp Here</div>
              <div style={{ marginTop: 6, fontSize: 12, color: '#333' }}>Company Seal / Stamp</div>
            </div>
          </div>

          {/* Actions */}
          <div className={classes.actionButtons}>
            <Button variant="contained" color="primary" startIcon={<DownloadIcon />} onClick={downloadPDF}>Download</Button>
            <Button variant="contained" color="default" startIcon={<SaveIcon />} onClick={saveInvoice}>Save to Invoices</Button>
            <Button variant="outlined" startIcon={<PrintIcon />} onClick={printPDF}>Print</Button>
            {isEditing ? (
              <>
                <Button variant="contained" color="primary" startIcon={<SaveIcon />} onClick={saveInvoice}>Save</Button>
                <Button variant="outlined" startIcon={<CancelIcon />} onClick={()=>setIsEditing(false)}>Cancel</Button>
              </>
            ) : (
              <Button variant="outlined" startIcon={<EditIcon />} onClick={()=>setIsEditing(true)}>Edit Invoice</Button>
            )}
          </div>
        </Paper>
      </Container>

      <Snackbar
        open={snackbar.open}
        onClose={()=>setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
        autoHideDuration={3000}
      />
    </div>
  )
}
