import React, { useState, useEffect } from 'react'
import { useHistory, useLocation, Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import decode from 'jwt-decode'
import styles from './Header.module.css'

import Button from '@material-ui/core/Button';
import ClickAwayListener from '@material-ui/core/ClickAwayListener';
import Grow from '@material-ui/core/Grow';
import Paper from '@material-ui/core/Paper';
import Popper from '@material-ui/core/Popper';
import MenuItem from '@material-ui/core/MenuItem';
import MenuList from '@material-ui/core/MenuList';
import { makeStyles } from '@material-ui/core/styles';
import Avatar from '@material-ui/core/Avatar';
import Menu from '@material-ui/core/Menu';



const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
  },
  paper: {
    marginRight: theme.spacing(2),
  },
}));



const Header = () => {
    const dispatch = useDispatch()
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('profile')))
    const history = useHistory()
    const location = useLocation()
    
    // Navigation menu states
    const [createMenuAnchor, setCreateMenuAnchor] = useState(null)
    const [operationsMenuAnchor, setOperationsMenuAnchor] = useState(null)
    const [reportsMenuAnchor, setReportsMenuAnchor] = useState(null)
    const [adminMenuAnchor, setAdminMenuAnchor] = useState(null)
    const [legacyMenuAnchor, setLegacyMenuAnchor] = useState(null)


    useEffect(() => {
        setUser(JSON.parse(localStorage.getItem('profile')))
    },[location])



    const logout =() => {
        dispatch({ type: 'LOGOUT' })
        history.push('/')
        setUser(null)
    }  


    useEffect(()=> {
        const token = user?.token
        // setUser(JSON.parse(localStorage.getItem('profile')))
        //If token expires, logout the user
        if(token) {
            const decodedToken = decode(token)
            if(decodedToken.exp * 1000 < new Date().getTime()) logout()
        }
        // eslint-disable-next-line
    }, [location, user]) //when location changes, set the user





  const classes = useStyles();
  const [open, setOpen] = React.useState(false);
  const anchorRef = React.useRef(null);

  const handleToggle = () => {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleClose = (event ) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) {
      return;
    }

    setOpen(false);
  };


  const openLink =(link) => {
      history.push(`/${link}`)
      setOpen(false);
  }
  
  const handleMenuClick = (event, setAnchor) => {
    setAnchor(event.currentTarget)
  }
  
  const handleMenuClose = (setAnchor) => {
    setAnchor(null)
  }
  
  const navigateAndClose = (path, setAnchor) => {
    history.push(path)
    setAnchor(null)
  }

  function handleListKeyDown(event) {
    if (event.key === 'Tab') {
      event.preventDefault();
      setOpen(false);
    }
  }

  // return focus to the button when we transitioned from !open -> open
  const prevOpen = React.useRef(open);
  React.useEffect(() => {
    if (prevOpen.current === true && open === false) {
      anchorRef.current.focus();
    }

    prevOpen.current = open;
  }, [open]);




    if(!user) return (
        <div className={styles.header2}>
         <img style={{width: '50px', cursor: 'pointer'}} onClick={()=> history.push('/')} src="/icons/adroit.png" alt="arc-invoice" />
        <button onClick={()=> history.push('/login')} className={styles.login}>Get started</button>
        </div>
    )
    
    return (
        <div className={styles.header}>
            {/* Logo */}
            <div className={styles.logo}>
                <img style={{width: '40px'}} src="/icons/adroit.png" alt="adroit-logo" />
                <span className={styles.logoText}>Adroit Solar</span>
            </div>
            
            {/* Navigation Menu */}
            <div className={styles.navigation}>
                <Link to="/dashboard" className={styles.navItem}>Dashboard</Link>
                <Link to="/reports/ca-reports" className={styles.navItem}>CA Reports</Link>
                
              
              
                
                <Link to="/clients" className={styles.navItem}>Customers</Link>
                <Link to="/products" className={styles.navItem}>Products</Link>
                <Link to="/quotations" className={styles.navItem}>Quotations</Link>
                <Link to="/orders" className={styles.navItem}>Orders</Link>
                {/* New: Quick access to New Invoice and the Invoices list */}
             
                <Link to="/invoices" className={styles.navItem}>Invoices</Link>
                
                {/* Operations Dropdown */}
                <Button 
                    className={styles.navItem}
                    onClick={(e) => handleMenuClick(e, setOperationsMenuAnchor)}
                >
                    Operations
                </Button>
                <Menu
                    anchorEl={operationsMenuAnchor}
                    open={Boolean(operationsMenuAnchor)}
                    onClose={() => handleMenuClose(setOperationsMenuAnchor)}
                >
                    
                    <MenuItem onClick={() => navigateAndClose('/payments', setOperationsMenuAnchor)}>Payments</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/services', setOperationsMenuAnchor)}>Services & AMC</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/site-surveys', setOperationsMenuAnchor)}>Site Surveys</MenuItem>
                    {/* Dealers menu item removed per request */}
                    <MenuItem onClick={() => navigateAndClose('/dealer-brand-feed', setOperationsMenuAnchor)}>Dealer Brand Feed</MenuItem>
                </Menu>
                
                {/* Reports Dropdown */}
                <Button 
                    className={styles.navItem}
                    onClick={(e) => handleMenuClick(e, setReportsMenuAnchor)}
                >
                    Reports
                </Button>
                <Menu
                    anchorEl={reportsMenuAnchor}
                    open={Boolean(reportsMenuAnchor)}
                    onClose={() => handleMenuClose(setReportsMenuAnchor)}
                >
                  
                    <MenuItem onClick={() => navigateAndClose('/reports/sales', setReportsMenuAnchor)}>Sales Reports</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/reports/customers', setReportsMenuAnchor)}>Customer Reports</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/reports/financial', setReportsMenuAnchor)}>Financial Reports</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/reports/installations', setReportsMenuAnchor)}>Installation Reports</MenuItem>
                    <MenuItem onClick={() => navigateAndClose('/expenses', setReportsMenuAnchor)}>Expenses</MenuItem>
                </Menu>
                
                {/* Admin Dropdown */}
                <Button 
                    className={styles.navItem}
                    onClick={(e) => handleMenuClick(e, setAdminMenuAnchor)}
                >
                    Admin
                </Button>
                <Menu
                    anchorEl={adminMenuAnchor}
                    open={Boolean(adminMenuAnchor)}
                    onClose={() => handleMenuClose(setAdminMenuAnchor)}
                >
                    <MenuItem onClick={() => navigateAndClose('/settings', setAdminMenuAnchor)}>Settings</MenuItem>
                </Menu>
            </div>
            
            {/* User Menu */}
            <div className={styles.userMenu}>
                <Button
                    ref={anchorRef}
                    aria-controls={open ? 'menu-list-grow' : undefined}
                    aria-haspopup="true"
                    onClick={handleToggle}
                    className={styles.userButton}
                >
                    <Avatar style={{backgroundColor: '#1976D2', width: 32, height: 32}}>
                        {user?.result?.name?.charAt(0)}
                    </Avatar>
                    <span className={styles.userName}>{user?.result?.name?.split(" ")[0]}</span>
                </Button>
                <Popper open={open} anchorEl={anchorRef.current} role={undefined} transition disablePortal>
                    {({ TransitionProps, placement }) => (
                        <Grow
                            {...TransitionProps}
                            style={{ transformOrigin: placement === 'bottom' ? 'center top' : 'center bottom' }}
                        >
                            <Paper elevation={3}>
                                <ClickAwayListener onClickAway={handleClose}>
                                    <MenuList autoFocusItem={open} id="menu-list-grow" onKeyDown={handleListKeyDown}>
                                        <MenuItem onClick={() => openLink('settings')}>Settings</MenuItem>
                                        <MenuItem onClick={() => logout()}>Logout</MenuItem>
                                    </MenuList>
                                </ClickAwayListener>
                            </Paper>
                        </Grow>
                    )}
                </Popper>
            </div>
        </div>
    )
}

export default Header
