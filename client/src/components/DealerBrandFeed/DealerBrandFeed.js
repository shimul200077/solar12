import React, { useEffect, useMemo, useState } from 'react'
import { Container, Paper, Typography, Grid, TextField, MenuItem, Button, Table, TableHead, TableRow, TableCell, TableBody, IconButton, Dialog, DialogTitle, DialogContent, DialogActions } from '@material-ui/core'
import { makeStyles } from '@material-ui/core/styles'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Save as SaveIcon, Cancel as CancelIcon, Refresh as RefreshIcon } from '@material-ui/icons'
import api from '../../utils/api'

const useStyles = makeStyles((theme) => ({
  root: { padding: theme.spacing(3), backgroundColor: '#f5f5f5', minHeight: '100vh' },
  header: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: theme.spacing(3), borderRadius: theme.spacing(1), marginBottom: theme.spacing(3) },
  card: { padding: theme.spacing(2) },
  actions: { display: 'flex', gap: theme.spacing(1), justifyContent: 'flex-end', marginTop: theme.spacing(2) },
  tablePaper: { padding: theme.spacing(2) }
}))

const unitOptions = ['unit', 'pcs', 'KW', 'Nos','Watt','Set']
const currencyOptions = ['INR', 'USD']

export default function DealerBrandFeed() {
  const classes = useStyles()
  const [dealers, setDealers] = useState([])
  const [selectedDealerId, setSelectedDealerId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null) // null=new, { _id: ... } edit
  const [form, setForm] = useState({ brand: '', category: '', item: '', cost: 0, unit: 'unit', currency: 'INR', notes: '', status: 'Active' })

  // Quick Add Dealer dialog
  const [dealerDialogOpen, setDealerDialogOpen] = useState(false)
  const [dealerSaving, setDealerSaving] = useState(false)
  const [dealerForm, setDealerForm] = useState({
    dealerCode: '',
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
  })

  const selectedDealer = useMemo(() => dealers.find(d => d._id === selectedDealerId), [dealers, selectedDealerId])

  const loadDealers = async () => {
    try {
      setLoading(true); setError('')
      const res = await api.get('/api/dealers', { params: { limit: 200 } })
      const data = res?.data?.data || []
      setDealers(Array.isArray(data) ? data : [])
      if (!selectedDealerId && data.length) setSelectedDealerId(data[0]._id)
    } catch (e) {
      console.error('Failed to load dealers', e)
      setError(e?.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  const openAddDealer = () => {
    setDealerForm({ dealerCode: '', companyName: '', contactPerson: '', phone: '', email: '', address: '', city: '', state: '' })
    setDealerDialogOpen(true)
  }

  const saveDealer = async () => {
    if (!dealerForm.companyName) { alert('Company name is required'); return }
    try {
      setDealerSaving(true)
      const resp = await api.post('/api/dealers', {
        dealerCode: dealerForm.dealerCode || undefined,
        companyName: dealerForm.companyName,
        contactPerson: dealerForm.contactPerson,
        phone: dealerForm.phone,
        email: dealerForm.email,
        address: dealerForm.address,
        city: dealerForm.city,
        state: dealerForm.state,
      })
      setDealerDialogOpen(false)
      await loadDealers()
      const newId = resp?.data?.data?._id
      if (newId) setSelectedDealerId(newId)
    } catch (e) {
      console.error('Add dealer failed', e)
      alert(e?.response?.data?.message || 'Failed to add dealer')
    } finally { setDealerSaving(false) }
  }

  useEffect(() => { loadDealers() }, [])

  const openNew = () => { setEditingRow(null); setForm({ brand: '', category: '', item: '', cost: 0, unit: 'unit', currency: 'INR', notes: '', status: 'Active' }); setEditorOpen(true) }
  const openEdit = (row) => { setEditingRow(row); setForm({ brand: row.brand || '', category: row.category || '', item: row.item || '', cost: row.cost || 0, unit: row.unit || 'unit', currency: row.currency || 'INR', notes: row.notes || '', status: row.status || 'Active' }); setEditorOpen(true) }

  const saveForm = async () => {
    if (!selectedDealerId) { alert('Select a dealer first'); return }
    try {
      setLoading(true)
      if (editingRow && editingRow._id) {
        await api.put(`/api/dealers/${selectedDealerId}/brands/${editingRow._id}`, form)
      } else {
        await api.post(`/api/dealers/${selectedDealerId}/brands`, form)
      }
      setEditorOpen(false)
      await loadDealers()
    } catch (e) {
      console.error('Save brand failed', e)
      alert(e?.response?.data?.message || 'Save failed')
    } finally { setLoading(false) }
  }

  const deleteRow = async (row) => {
    if (!selectedDealerId || !row?._id) return
    if (!window.confirm('Delete this brand entry?')) return
    try {
      setLoading(true)
      await api.delete(`/api/dealers/${selectedDealerId}/brands/${row._id}`)
      await loadDealers()
    } catch (e) {
      console.error('Delete failed', e)
      alert(e?.response?.data?.message || 'Delete failed')
    } finally { setLoading(false) }
  }

  return (
    <div className={classes.root}>
      <Container maxWidth="lg">
        <Paper className={classes.header}>
          <Typography variant="h5" style={{ fontWeight: 'bold' }}>Dealer Brand Feed</Typography>
          <Typography variant="subtitle1">Brand-wise items and pricing per dealer</Typography>
        </Paper>

        <Paper className={classes.card} style={{ marginBottom: 16 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField select fullWidth label="Select Dealer" value={selectedDealerId} onChange={(e)=>setSelectedDealerId(e.target.value)} disabled={loading}>
                {dealers.map(d => (
                  <MenuItem key={d._id} value={d._id}>{d.companyName} {d.dealerCode ? `(${d.dealerCode})` : ''}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6} style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Button onClick={openAddDealer}>+ Add Dealer</Button>
              <Button startIcon={<RefreshIcon />} onClick={loadDealers} disabled={loading}>Refresh</Button>
              <Button color="primary" variant="contained" startIcon={<AddIcon />} onClick={openNew} disabled={!selectedDealerId}>Add Brand Line</Button>
            </Grid>
          </Grid>
          {error && <Typography color="error" style={{ marginTop: 8 }}>{error}</Typography>}
        </Paper>

        <Paper className={classes.tablePaper}>
          <Typography variant="h6" style={{ marginBottom: 8 }}>Brand Lines</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Brand</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Item</TableCell>
                <TableCell align="right">Cost</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell>Currency</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(selectedDealer?.brands || []).map((row) => (
                <TableRow key={row._id || row.item+row.brand}>
                  <TableCell>{row.brand}</TableCell>
                  <TableCell>{row.category}</TableCell>
                  <TableCell>{row.item}</TableCell>
                  <TableCell align="right">{Number(row.cost || 0).toLocaleString()}</TableCell>
                  <TableCell>{row.unit}</TableCell>
                  <TableCell>{row.currency}</TableCell>
                  <TableCell>{row.notes}</TableCell>
                  <TableCell>{row.status}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={()=>openEdit(row)}><EditIcon /></IconButton>
                    <IconButton size="small" onClick={()=>deleteRow(row)}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {(!selectedDealer?.brands || selectedDealer?.brands.length === 0) && (
                <TableRow><TableCell colSpan={9} align="center" style={{ color: '#777' }}>No brand lines added yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      </Container>

      <Dialog open={editorOpen} onClose={()=>setEditorOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingRow ? 'Edit Brand Line' : 'Add Brand Line'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField label="Brand" fullWidth value={form.brand} onChange={(e)=>setForm({ ...form, brand: e.target.value })} required />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField label="Category" fullWidth value={form.category} onChange={(e)=>setForm({ ...form, category: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Item / Spec" fullWidth value={form.item} onChange={(e)=>setForm({ ...form, item: e.target.value })} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Cost" type="number" fullWidth value={form.cost} onChange={(e)=>setForm({ ...form, cost: parseFloat(e.target.value)||0 })} />
            </Grid>
            <Grid item xs={6}>
              <TextField select label="Unit" fullWidth value={form.unit} onChange={(e)=>setForm({ ...form, unit: e.target.value })}>
                {unitOptions.map(u => <MenuItem key={u} value={u}>{u}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField select label="Currency" fullWidth value={form.currency} onChange={(e)=>setForm({ ...form, currency: e.target.value })}>
                {currencyOptions.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField select label="Status" fullWidth value={form.status} onChange={(e)=>setForm({ ...form, status: e.target.value })}>
                {['Active','Inactive'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField label="Notes" fullWidth multiline rows={3} value={form.notes} onChange={(e)=>setForm({ ...form, notes: e.target.value })} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button startIcon={<CancelIcon />} onClick={()=>setEditorOpen(false)}>Cancel</Button>
          <Button color="primary" variant="contained" startIcon={<SaveIcon />} onClick={saveForm} disabled={!form.brand}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Quick Add Dealer Dialog */}
      <Dialog open={dealerDialogOpen} onClose={()=>setDealerDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Dealer</DialogTitle>
        <DialogContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}><TextField label="Dealer Code" fullWidth value={dealerForm.dealerCode} onChange={(e)=>setDealerForm({ ...dealerForm, dealerCode: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="Company Name" fullWidth required value={dealerForm.companyName} onChange={(e)=>setDealerForm({ ...dealerForm, companyName: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="Contact Person" fullWidth value={dealerForm.contactPerson} onChange={(e)=>setDealerForm({ ...dealerForm, contactPerson: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="Phone" fullWidth value={dealerForm.phone} onChange={(e)=>setDealerForm({ ...dealerForm, phone: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="Email" fullWidth value={dealerForm.email} onChange={(e)=>setDealerForm({ ...dealerForm, email: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField label="Address" fullWidth value={dealerForm.address} onChange={(e)=>setDealerForm({ ...dealerForm, address: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="City" fullWidth value={dealerForm.city} onChange={(e)=>setDealerForm({ ...dealerForm, city: e.target.value })} /></Grid>
            <Grid item xs={12} md={6}><TextField label="State" fullWidth value={dealerForm.state} onChange={(e)=>setDealerForm({ ...dealerForm, state: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setDealerDialogOpen(false)}>Cancel</Button>
          <Button color="primary" variant="contained" startIcon={<SaveIcon />} onClick={saveDealer} disabled={dealerSaving || !dealerForm.companyName}>{dealerSaving ? 'Saving...' : 'Save Dealer'}</Button>
        </DialogActions>
      </Dialog>
    </div>
  )
}
