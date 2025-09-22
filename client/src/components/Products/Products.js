import React, { useState, useEffect } from 'react'
import { Container, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Grid, IconButton, Chip } from '@material-ui/core'
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Visibility as ViewIcon } from '@material-ui/icons'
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
        background: 'linear-gradient(45deg, #FE6B8B 30%, #FF8E53 90%)',
        border: 0,
        borderRadius: 3,
        boxShadow: '0 3px 5px 2px rgba(255, 105, 135, .3)',
        color: 'white',
        height: 48,
        padding: '0 30px',
    }
}))

const Products = () => {
    const classes = useStyles()
    const [products, setProducts] = useState([])
    const [open, setOpen] = useState(false)
    const [editMode, setEditMode] = useState(false)
    const [currentProduct, setCurrentProduct] = useState({
        name: '',
        category: '',
        description: '',
        hsn: '',
        specifications: {
            wattage: '',
            voltage: '',
            capacity: '',
            efficiency: '',
            warranty: '',
            dimensions: '',
            weight: ''
        },
        pricing: {
            basePrice: '',
            dealerPrice: '',
            customerPrice: '',
            gstRate: 18
        },
        supplier: {
            name: '',
            contact: '',
            email: ''
        },
        isActive: true
    })

    useEffect(() => {
        fetchProducts()
    }, [])

    const fetchProducts = async () => {
        try {
            const token = localStorage.getItem('token')
            const headers = {}
            
            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }
            
            const response = await fetch('/api/products?isActive=all', { headers })
            
            if (response.ok) {
                const data = await response.json()
                console.log('Fetched products:', data)
                setProducts(data.data || [])
            } else {
                console.error('Failed to fetch products:', response.status)
                if (response.status === 401) {
                    console.log('Authentication failed, but continuing with public access')
                }
            }
        } catch (error) {
            console.error('Error fetching products:', error)
        }
    }

    const handleSubmit = async () => {
        try {
            // Validate required fields
            if (!currentProduct.name || !currentProduct.category) {
                alert('Please fill in Product Name and Category')
                return
            }

            if (!currentProduct.pricing.basePrice) {
                alert('Please enter Base Price')
                return
            }

            const token = localStorage.getItem('token')
            // Temporarily allow without token for testing
            // if (!token) {
            //     alert('Please login to continue')
            //     return
            // }

            console.log('Submitting product data:', currentProduct)
            
            const url = editMode ? `/api/products/${currentProduct._id}` : '/api/products'
            const method = editMode ? 'PUT' : 'POST'
            
            const headers = { 
                'Content-Type': 'application/json'
            }
            
            // Only add Authorization header if token exists
            if (token) {
                headers['Authorization'] = `Bearer ${token}`
            }
            
            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(currentProduct)
            })

            console.log('Response status:', response.status)
            
            if (response.ok) {
                const result = await response.json()
                console.log('Product saved successfully:', result)
                fetchProducts()
                handleClose()
                alert(editMode ? 'Product updated successfully!' : 'Product added successfully!')
            } else {
                const error = await response.json()
                console.error('Error response:', error)
                
                if (response.status === 401) {
                    alert('Authentication failed. Please login again.')
                    localStorage.removeItem('token')
                } else if (response.status === 400) {
                    alert(`Validation Error: ${error.message || 'Invalid data provided'}`)
                } else {
                    alert(`Error: ${error.message || 'Failed to save product'}`)
                }
            }
        } catch (error) {
            console.error('Network error saving product:', error)
            alert('Network error occurred. Please check your connection and try again.')
        }
    }

    const handleEdit = (product) => {
        console.log('Editing product:', product)
        // Ensure the product data structure matches our form
        const editProduct = {
            ...product,
            specifications: product.specifications || {
                wattage: '',
                voltage: '',
                capacity: '',
                efficiency: '',
                warranty: '',
                dimensions: '',
                weight: ''
            },
            pricing: product.pricing || {
                basePrice: '',
                dealerPrice: '',
                customerPrice: '',
                gstRate: 18
            },
            supplier: product.supplier || {
                name: '',
                contact: '',
                email: ''
            }
        }
        setCurrentProduct(editProduct)
        setEditMode(true)
        setOpen(true)
    }

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this product?')) {
            try {
                const token = localStorage.getItem('token')
                const response = await fetch(`/api/products/${id}`, { 
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                })
                if (response.ok) {
                    fetchProducts()
                    alert('Product deleted successfully!')
                } else {
                    const error = await response.json()
                    alert(`Error: ${error.message || 'Failed to delete product'}`)
                }
            } catch (error) {
                console.error('Error deleting product:', error)
                alert('Network error occurred while deleting product')
            }
        }
    }

    const handleClose = () => {
        setOpen(false)
        setEditMode(false)
        setCurrentProduct({
            name: '',
            category: '',
            description: '',
            hsn: '',
            specifications: {
                wattage: '',
                voltage: '',
                capacity: '',
                efficiency: '',
                warranty: '',
                dimensions: '',
                weight: ''
            },
            pricing: {
                basePrice: '',
                dealerPrice: '',
                customerPrice: '',
                gstRate: 18
            },
            supplier: {
                name: '',
                contact: '',
                email: ''
            },
            isActive: true
        })
    }

    const handleAdd = () => {
        setEditMode(false)
        setOpen(true)
    }

    return (
        <div className={classes.root}>
            <Container maxWidth="lg">
                <div className={classes.header}>
                    <Typography variant="h4" component="h1">
                        Product Catalog
                    </Typography>
                    <Button
                        className={classes.addButton}
                        startIcon={<AddIcon />}
                        onClick={handleAdd}
                    >
                        Add Product
                    </Button>
                </div>

                <TableContainer component={Paper} className={classes.tableContainer}>
                    <Table>
                        <TableHead>
                            <TableRow style={{ backgroundColor: '#f5f5f5' }}>
                                <TableCell><strong>Name</strong></TableCell>
                                <TableCell><strong>Category</strong></TableCell>
                                <TableCell><strong>HSN Code</strong></TableCell>
                                <TableCell><strong>Base Price (₹)</strong></TableCell>
                                <TableCell><strong>GST Rate</strong></TableCell>
                                <TableCell><strong>Warranty</strong></TableCell>
                                <TableCell><strong>Status</strong></TableCell>
                                <TableCell><strong>Actions</strong></TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {products.map((product) => (
                                <TableRow key={product._id}>
                                    <TableCell>{product.name}</TableCell>
                                    <TableCell>{product.category}</TableCell>
                                    <TableCell>{product.hsn || 'N/A'}</TableCell>
                                    <TableCell>₹{product.pricing?.basePrice?.toLocaleString() || 'N/A'}</TableCell>
                                    <TableCell>{product.pricing?.gstRate || 18}%</TableCell>
                                    <TableCell>{product.specifications?.warranty || 'N/A'}</TableCell>
                                    <TableCell>
                                        <Chip 
                                            label={product.isActive ? 'Active' : 'Inactive'} 
                                            color={product.isActive ? 'primary' : 'default'}
                                            size="small"
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <IconButton onClick={() => handleEdit(product)} size="small">
                                            <EditIcon />
                                        </IconButton>
                                        <IconButton onClick={() => handleDelete(product._id)} size="small">
                                            <DeleteIcon />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
                    <DialogTitle>{editMode ? 'Edit Product' : 'Add New Product'}</DialogTitle>
                    <DialogContent>
                        <Grid container spacing={2} style={{ marginTop: 8 }}>
                            {/* Basic Information */}
                            <Grid item xs={12}>
                                <Typography variant="h6" style={{ marginBottom: 16, color: '#1976d2' }}>Basic Information</Typography>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="Product Name *"
                                    value={currentProduct.name}
                                    onChange={(e) => setCurrentProduct({...currentProduct, name: e.target.value})}
                                    required
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    select
                                    label="Category *"
                                    value={currentProduct.category}
                                    onChange={(e) => setCurrentProduct({...currentProduct, category: e.target.value})}
                                    SelectProps={{ native: true }}
                                    required
                                >
                                    <option value="">Select Category</option>
                                    <option value="Solar Panel">Solar Panel</option>
                                    <option value="Inverter">Inverter</option>
                                    <option value="Battery">Battery</option>
                                    <option value="Mounting Structure">Mounting Structure</option>
                                    <option value="Cables">Cables</option>
                                    <option value="Accessories">Accessories</option>
                                    <option value="Service">Service</option>
                                </TextField>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="HSN Code"
                                    value={currentProduct.hsn}
                                    onChange={(e) => setCurrentProduct({...currentProduct, hsn: e.target.value})}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    select
                                    label="Status"
                                    value={currentProduct.isActive}
                                    onChange={(e) => setCurrentProduct({...currentProduct, isActive: e.target.value === 'true'})}
                                    SelectProps={{ native: true }}
                                >
                                    <option value={true}>Active</option>
                                    <option value={false}>Inactive</option>
                                </TextField>
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Description"
                                    multiline
                                    rows={3}
                                    value={currentProduct.description}
                                    onChange={(e) => setCurrentProduct({...currentProduct, description: e.target.value})}
                                />
                            </Grid>

                            {/* Pricing Information */}
                            <Grid item xs={12}>
                                <Typography variant="h6" style={{ marginTop: 16, marginBottom: 16, color: '#1976d2' }}>Pricing Information</Typography>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Base Price (₹) *"
                                    type="number"
                                    value={currentProduct.pricing.basePrice}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        pricing: {...currentProduct.pricing, basePrice: parseFloat(e.target.value) || ''}
                                    })}
                                    required
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Dealer Price (₹)"
                                    type="number"
                                    value={currentProduct.pricing.dealerPrice}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        pricing: {...currentProduct.pricing, dealerPrice: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Customer Price (₹)"
                                    type="number"
                                    value={currentProduct.pricing.customerPrice}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        pricing: {...currentProduct.pricing, customerPrice: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField
                                    fullWidth
                                    label="GST Rate (%)"
                                    type="number"
                                    value={currentProduct.pricing.gstRate}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        pricing: {...currentProduct.pricing, gstRate: parseFloat(e.target.value) || 18}
                                    })}
                                />
                            </Grid>

                            {/* Technical Specifications */}
                            <Grid item xs={12}>
                                <Typography variant="h6" style={{ marginTop: 16, marginBottom: 16, color: '#1976d2' }}>Technical Specifications</Typography>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Wattage (W)"
                                    type="number"
                                    value={currentProduct.specifications.wattage}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, wattage: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Voltage (V)"
                                    type="number"
                                    value={currentProduct.specifications.voltage}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, voltage: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Capacity"
                                    value={currentProduct.specifications.capacity}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, capacity: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Efficiency (%)"
                                    type="number"
                                    value={currentProduct.specifications.efficiency}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, efficiency: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Warranty"
                                    value={currentProduct.specifications.warranty}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, warranty: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Weight (kg)"
                                    type="number"
                                    value={currentProduct.specifications.weight}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, weight: parseFloat(e.target.value) || ''}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="Dimensions"
                                    value={currentProduct.specifications.dimensions}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        specifications: {...currentProduct.specifications, dimensions: e.target.value}
                                    })}
                                    placeholder="e.g., 1956 x 992 x 40 mm"
                                />
                            </Grid>

                            {/* Supplier Information */}
                            <Grid item xs={12}>
                                <Typography variant="h6" style={{ marginTop: 16, marginBottom: 16, color: '#1976d2' }}>Supplier Information</Typography>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Supplier Name"
                                    value={currentProduct.supplier.name}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        supplier: {...currentProduct.supplier, name: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Supplier Contact"
                                    value={currentProduct.supplier.contact}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        supplier: {...currentProduct.supplier, contact: e.target.value}
                                    })}
                                />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                                <TextField
                                    fullWidth
                                    label="Supplier Email"
                                    type="email"
                                    value={currentProduct.supplier.email}
                                    onChange={(e) => setCurrentProduct({
                                        ...currentProduct, 
                                        supplier: {...currentProduct.supplier, email: e.target.value}
                                    })}
                                />
                            </Grid>
                        </Grid>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleClose}>Cancel</Button>
                        <Button onClick={handleSubmit} variant="contained" color="primary">
                            {editMode ? 'Update Product' : 'Add Product'}
                        </Button>
                    </DialogActions>
                </Dialog>
            </Container>
        </div>
    )
}

export default Products
