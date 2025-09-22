/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { withStyles } from '@material-ui/core/styles';
import Button from '@material-ui/core/Button';
import Dialog from '@material-ui/core/Dialog';
import MuiDialogTitle from '@material-ui/core/DialogTitle';
import MuiDialogContent from '@material-ui/core/DialogContent';
import MuiDialogActions from '@material-ui/core/DialogActions';
import IconButton from '@material-ui/core/IconButton';
import CloseIcon from '@material-ui/icons/Close';
import Typography from '@material-ui/core/Typography';

import { useDispatch, useSelector } from 'react-redux'
import { createClient, updateClient } from '../../actions/clientActions'
import { useSnackbar } from 'react-simple-snackbar'

const styles = (theme) => ({
  root: {
    margin: 0,
    padding: theme.spacing(2),
    backgroundColor: '#1976D2',
    marginLeft: 0,
  },
  closeButton: {
    position: 'absolute',
    right: theme.spacing(1),
    top: theme.spacing(1),
    color: 'white',
  },
});

const DialogTitle = withStyles(styles)((props) => {
  const { children, classes, onClose, ...other } = props;
  return (
    <MuiDialogTitle disableTypography className={classes.root} {...other}>
      <Typography variant="h6">{children}</Typography>
      {onClose ? (
        <IconButton aria-label="close" className={classes.closeButton} onClick={onClose}>
          <CloseIcon />
        </IconButton>
      ) : null}
    </MuiDialogTitle>
  );
});

const DialogContent = withStyles((theme) => ({
  root: {
    padding: theme.spacing(3),
  },
}))(MuiDialogContent);

const DialogActions = withStyles((theme) => ({
  root: {
    margin: 0,
    padding: theme.spacing(1),
  },
}))(MuiDialogActions);

const AddClient = ({ setOpen, open, currentId, setCurrentId }) => {
  const location = useLocation()
  const [clientData, setClientData] = useState({ 
    firstName: '', 
    lastName: '', 
    name: '', 
    email: '', 
    phone: '', 
    secondaryPhone: '',
    address: '', 
    companyName: '',
    companyRegistrationNo: '',
    gstNumber: '',
    panNumber: '',
    customerType: '',
    dateOfBirth: '',
    userId: '' 
  })
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('profile')))
  const dispatch = useDispatch()
  const client = useSelector((state) => currentId ? state.clients.clients.find((c) => c._id === currentId) : null)
  // eslint-disable-next-line 
  const [openSnackbar, closeSnackbar] = useSnackbar()


  useEffect(() => {
    if (client) {
      setClientData({
        firstName: client.firstName || client.name?.split(' ')[0] || '',
        lastName: client.lastName || client.name?.split(' ')[1] || '',
        name: client.name || '',
        email: client.email || '',
        phone: client.phone || '',
        secondaryPhone: client.secondaryPhone || '',
        address: client.address || '',
        companyName: client.companyName || '',
        companyRegistrationNo: client.companyRegistrationNo || '',
        gstNumber: client.gstNumber || '',
        panNumber: client.panNumber || '',
        customerType: client.customerType || '',
        dateOfBirth: client.dateOfBirth || '',
        userId: client.userId || []
      })
    }
  }, [client])

  useEffect(() => {
    setUser(JSON.parse(localStorage.getItem('profile')))
    // setClientData({...clientData, userId: user?.result?._id})
  }, [location])


  useEffect(() => {
    var checkId = user?.result?._id
    if (checkId !== undefined) {
      setClientData({ ...clientData, userId: [checkId] })
    } else {
      setClientData({ ...clientData, userId: [user?.result?.googleId] })
    }

  }, [location])


  const handleSubmitClient = (e) => {
    e.preventDefault()
    
    // Basic validation
    if (!clientData.firstName.trim() && !clientData.name.trim()) {
      openSnackbar("First Name is required")
      return
    }
    if (!clientData.email.trim()) {
      openSnackbar("Email is required")
      return
    }
    if (!clientData.phone.trim()) {
      openSnackbar("Phone is required")
      return
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(clientData.email)) {
      openSnackbar("Please enter a valid email address")
      return
    }
    
    // Ensure name is set from firstName and lastName
    const fullName = `${clientData.firstName} ${clientData.lastName}`.trim()
    const updatedClientData = {
      ...clientData,
      name: fullName || clientData.name
    }
    
    if (currentId) {
      dispatch(updateClient(currentId, updatedClientData, openSnackbar))
    } else {
      dispatch(createClient(updatedClientData, openSnackbar))
    }

    clear()
    handleClose()
  }

  const clear = () => {
    setCurrentId(null)
    setClientData({ 
      firstName: '', 
      lastName: '', 
      name: '', 
      email: '', 
      phone: '', 
      secondaryPhone: '',
      address: '', 
      companyName: '',
      companyRegistrationNo: '',
      gstNumber: '',
      panNumber: '',
      customerType: '',
      dateOfBirth: '',
      userId: [] 
    })
  }

  const handleClose = () => {
    setOpen(false);
    clear(); // Clear form data when closing
  };

  const inputStyle = {
    display: "block",
    padding: "1.4rem 0.75rem",
    width: "100%",
    fontSize: "0.8rem",
    lineHeight: 1.25,
    color: "#55595c",
    backgroundColor: "#fff",
    backgroundImage: "none",
    backgroundClip: "padding-box",
    borderTop: "0",
    borderRight: "0",
    borderBottom: "1px solid #eee",
    borderLeft: "0",
    borderRadius: "3px",
    transition: "all 0.25s cubic-bezier(0.4, 0, 1, 1)"
  }


  return (
    <div>
      <form >
        <Dialog
          onClose={(e, reason) => {
            if (reason !== 'backdropClick') {
              handleClose()
            }
          }}
          aria-labelledby="customized-dialog-title"
          open={open} fullWidth
        >
          <DialogTitle id="customized-dialog-title" onClose={handleClose} style={{ paddingLeft: '20px', color: 'white' }}>
            {currentId ? 'Edit Customer' : 'Add new Client'}
          </DialogTitle>
          <DialogContent dividers>


            <div className="customInputs">
              {/* Basic Information */}
              <h3 style={{ color: '#1976D2', marginBottom: '15px', fontSize: '16px' }}>Basic Information</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <input
                  placeholder="First Name *"
                  style={inputStyle}
                  name='firstName'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, firstName: e.target.value, name: e.target.value + ' ' + (clientData.lastName || '') })}
                  value={clientData.firstName}
                />
                <input
                  placeholder="Last Name *"
                  style={inputStyle}
                  name='lastName'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, lastName: e.target.value, name: (clientData.firstName || '') + ' ' + e.target.value })}
                  value={clientData.lastName}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <input
                  placeholder="Email *"
                  style={inputStyle}
                  name='email'
                  type='email'
                  onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                  value={clientData.email}
                />
                <input
                  placeholder="Phone No. *"
                  style={inputStyle}
                  name='phone'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                  value={clientData.phone}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                <input
                  placeholder="Secondary Phone"
                  style={inputStyle}
                  name='secondaryPhone'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, secondaryPhone: e.target.value })}
                  value={clientData.secondaryPhone}
                />
                <input
                  placeholder="Date of Birth (dd/mm/yyyy)"
                  style={inputStyle}
                  name='dateOfBirth'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, dateOfBirth: e.target.value })}
                  value={clientData.dateOfBirth}
                />
              </div>

              <select
                style={{...inputStyle, marginBottom: '20px'}}
                name='customerType'
                onChange={(e) => setClientData({ ...clientData, customerType: e.target.value })}
                value={clientData.customerType}
              >
                <option value="">Select Customer Type</option>
                <option value="Individual">Individual</option>
                <option value="Business">Business</option>
                <option value="Corporate">Corporate</option>
              </select>

              {/* Company Information */}
              <h3 style={{ color: '#1976D2', marginBottom: '15px', fontSize: '16px' }}>Company Information</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <input
                  placeholder="Company Name *"
                  style={inputStyle}
                  name='companyName'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, companyName: e.target.value })}
                  value={clientData.companyName}
                />
                <input
                  placeholder="Company Registration No."
                  style={inputStyle}
                  name='companyRegistrationNo'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, companyRegistrationNo: e.target.value })}
                  value={clientData.companyRegistrationNo}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <input
                  placeholder="GST Number *"
                  style={inputStyle}
                  name='gstNumber'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, gstNumber: e.target.value })}
                  value={clientData.gstNumber}
                />
                <input
                  placeholder="Pan Number *"
                  style={inputStyle}
                  name='panNumber'
                  type='text'
                  onChange={(e) => setClientData({ ...clientData, panNumber: e.target.value })}
                  value={clientData.panNumber}
                />
              </div>

              <textarea
                placeholder="Address"
                style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                name='address'
                onChange={(e) => setClientData({ ...clientData, address: e.target.value })}
                value={clientData.address}
              />
            </div>

          </DialogContent>
          <DialogActions>
            <Button onClick={handleSubmitClient} variant="contained" style={{ marginRight: '25px' }} >
              Save Customer
            </Button>
          </DialogActions>
        </Dialog>
      </form>
    </div>
  );
}

export default AddClient