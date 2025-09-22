import React, { useState, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'

const NavBar = () => {

  const location = useLocation()
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('profile')))

  useEffect(() => {
    setUser(JSON.parse(localStorage.getItem('profile')))
  }, [location])

    if(!user) return null

    return (
        <div>
           <nav className="navbar">
  <ul className="navbar-nav">
    <li className="logo">
      <a href="/dashboard" className="nav-link">
        <span className="link-text logo-text"><img style={{width: '50px'}} src="/icons/adroit.png" alt="arc-invoice" /></span>
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-arrow-right"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
      </a>
    </li>
    <li className="nav-item">
      <Link to="/dashboard" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-pie-chart"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path><path d="M22 12A10 10 0 0 0 12 2v10z"></path></svg>
        <span className="link-text">Dashboard</span>
      </Link>
    </li>
    <li className="nav-item">
      <Link to="/reports/ca-reports" className="nav-link">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-file-text"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        <span className="link-text">CA Reports</span>
      </Link>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-plus"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        <span className="link-text">Create</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/invoice" className="dropdown-link">New Invoice</a></li>
        <li><a href="/quotations/new" className="dropdown-link">New Quotation</a></li>
        <li><a href="/orders/new" className="dropdown-link">New Order</a></li>
        <li><a href="/customers/new" className="dropdown-link">New Customer</a></li>
        <li><a href="/products/new" className="dropdown-link">New Product</a></li>
        <li><a href="/site-surveys/new" className="dropdown-link">New Site Survey</a></li>
        <li><a href="/expenses/new" className="dropdown-link">New Expense</a></li>
      </ul>
    </li>
   
    <li className="nav-item">
      <a href="/customers" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-users"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
        <span className="link-text">Customers</span>
      </a>
    </li>
    <li className="nav-item">
      <a href="/products" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-package"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
        <span className="link-text">Products</span>
      </a>
    </li>
    <li className="nav-item">
      <a href="/quotations" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-file-text"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        <span className="link-text">Quotations</span>
      </a>
    </li>
    <li className="nav-item">
      <a href="/orders" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-shopping-cart"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
        <span className="link-text">Orders</span>
      </a>
    </li>
    <li className="nav-item">
      <a href="/payments" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-credit-card"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
        <span className="link-text">Payments</span>
      </a>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-tool"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
        <span className="link-text">Operations</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/installations" className="dropdown-link">Installations</a></li>
        <li><a href="/services" className="dropdown-link">Services & AMC</a></li>
        <li><a href="/site-surveys" className="dropdown-link">Site Surveys</a></li>
        <li><a href="/dealers" className="dropdown-link">Dealers</a></li>
      </ul>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-bar-chart-2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
        <span className="link-text">Reports</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/reports/ca-reports" className="dropdown-link">CA Reports</a></li>
        <li><a href="/reports/sales" className="dropdown-link">Sales Reports</a></li>
        <li><a href="/reports/customers" className="dropdown-link">Customer Reports</a></li>
        <li><a href="/reports/financial" className="dropdown-link">Financial Reports</a></li>
        <li><a href="/reports/installations" className="dropdown-link">Installation Reports</a></li>
        <li><a href="/expenses" className="dropdown-link">Expenses</a></li>
      </ul>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-shield"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
        <span className="link-text">Admin</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/users" className="dropdown-link">User Management</a></li>
        <li><a href="/roles" className="dropdown-link">Roles & Permissions</a></li>
        <li><a href="/settings" className="dropdown-link">Settings</a></li>
      </ul>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-message-circle"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
        <span className="link-text">Communication</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/whatsapp" className="dropdown-link">WhatsApp</a></li>
        <li><a href="/email-templates" className="dropdown-link">Email Templates</a></li>
        <li><a href="/notifications" className="dropdown-link">Notifications</a></li>
      </ul>
    </li>
    <li className="nav-item has-dropdown">
      <a href="#" className="nav-link">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-archive"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg>
        <span className="link-text">Legacy</span>
      </a>
      <ul className="dropdown-menu">
        <li><a href="/solar-installation" className="dropdown-link">Solar Installation</a></li>
        <li><a href="/solar-quotation-commercial" className="dropdown-link">Solar Quotation Commercial</a></li>
        <li><a href="/solar-quotation-housing" className="dropdown-link">Solar Quotation Housing</a></li>
        <li><a href="/solar-dealer-pricing" className="dropdown-link">Solar Dealer Pricing</a></li>
        <li><a href="/quotation-history" className="dropdown-link">Quotation History</a></li>
      </ul>
    </li>
  </ul>
</nav>
 
        </div>
    )
}

export default NavBar
