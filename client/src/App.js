
import React, { useState } from 'react'
import { BrowserRouter, Route, Switch, Redirect } from 'react-router-dom'
import SnackbarProvider from 'react-simple-snackbar'
import './App.css'
import { ThemeProvider } from '@material-ui/core/styles'
import { CssBaseline } from '@material-ui/core'
import theme from './theme'
import Home from './components/Home/Home';
import NewInvoicePage from './components/Invoice/Invoice';
import SolarInvoice from './components/SolarInvoice/SolarInvoice';
import Invoices from './components/Invoices/Invoices';
import InvoiceDetails from './components/InvoiceDetails/InvoiceDetails'
import ClientList from './components/Clients/ClientList'
import Login from './components/Login/Login'
import Dashboard from './components/Dashboard/Dashboard';
import Footer from './components/Footer/Footer';
import Header from './components/Header/Header';
import Settings from './components/Settings/Settings';
import Forgot from './components/Password/Forgot'
import Reset from './components/Password/Reset'
import SolarInstallation from './components/SolarInstallation/SolarInstallation'
import SolarQuotation from './components/SolarQuotation/SolarQuotationHousing'
import SolarDashboard from './components/SolarDashboard/SolarDashboard'
import DealerManagement from './components/DealerManagement/DealerManagement'
import DealerRates from './components/DealerRates/DealerRates'
import DealerBrandFeed from './components/DealerBrandFeed/DealerBrandFeed'
import SolarDealerPricing from './components/SolarDealerPricing/SolarDealerPricing'
import QuotationHistory from './components/QuotationHistory/QuotationHistory'
import DocumentSidebar from './components/DocumentSidebar/DocumentSidebar'
import DocumentList from './components/DocumentList/DocumentList'
import Products from './components/Products/Products'
import Quotations from './components/Quotations/Quotations'
import Orders from './components/Orders/Orders'
import Payments from './components/Payments/Payments'
import Services from './components/Services/Services'
import SiteSurveys from './components/SiteSurveys/SiteSurveys'
import SalesReports from './components/Reports/SalesReports'
import CustomerReports from './components/Reports/CustomerReports'
import FinancialReports from './components/Reports/FinancialReports'
import InstallationReports from './components/Reports/InstallationReports'
import CAReports from './components/Reports/CAReports'
import Expenses from './components/Expenses/Expenses'

function App() {

  const user = JSON.parse(localStorage.getItem('profile'))
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isDocumentListOpen, setIsDocumentListOpen] = useState(false)

  const handleDataExtracted = (data) => {
    console.log('Data extracted:', data)
    // Data will be stored in localStorage by the sidebar component
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <SnackbarProvider>
          <div className="App">
            <Header />
            <div className="app-layout" style={{ paddingTop: '70px' }}>
              <div className="main-content">
              <Switch>
                <Route path="/" exact>
                  <Redirect to="/dashboard" />
                </Route>
                <Route path="/dashboard" component={Dashboard} />
                <Route path="/invoice" exact component={SolarInvoice} />
                <Route path="/edit/invoice/:id" component={NewInvoicePage} />
                <Route path="/invoices" component={Invoices} />
                <Route path="/invoice/:id" component={InvoiceDetails} />
                <Route path="/clients" component={ClientList} />
                <Route path="/login" component={Login} />
                <Route path="/settings" component={Settings} />
                <Route path="/forgot" component={Forgot} />
                <Route path="/reset" component={Reset} />
                <Route path="/solar-installation" component={SolarInstallation} />
                <Route path="/solar-quotation-commercial" component={SolarQuotation} />
                <Route path="/solar-quotation-housing" component={SolarQuotation} />
                <Route path="/solar-dashboard" component={SolarDashboard} />
                <Route path="/dealer-management" component={DealerManagement} />
                <Route path="/dealer-rates" component={DealerRates} />
                <Route path="/dealer-brand-feed" component={DealerBrandFeed} />
                <Route path="/solar-dealer-pricing" component={SolarDealerPricing} />
                <Route path="/quotation-history" component={QuotationHistory} />
                <Route path="/products" component={Products} />
                <Route path="/quotations" component={Quotations} />
                <Route path="/orders" component={Orders} />
                <Route path="/payments" component={Payments} />
                <Route path="/services" component={Services} />
                <Route path="/site-surveys" component={SiteSurveys} />
                {/** Dealers route removed per request */}
                <Route path="/reports/sales" component={SalesReports} />
                <Route path="/reports/customers" component={CustomerReports} />
                <Route path="/reports/financial" component={FinancialReports} />
                <Route path="/reports/installations" component={InstallationReports} />
                <Route path="/reports/ca-reports" component={CAReports} />
                <Route path="/expenses" component={Expenses} />
                </Switch>
              </div>
            </div>
            
            {/* Document Upload/Scan Sidebar */}
            <DocumentSidebar 
              isOpen={isSidebarOpen}
              onClose={() => setIsSidebarOpen(false)}
              onDataExtracted={handleDataExtracted}
            />
            
            {/* Document List Modal */}
            <DocumentList 
              isOpen={isDocumentListOpen}
              onClose={() => setIsDocumentListOpen(false)}
            />
            
            {/* Floating Action Buttons */}
            {user && (
              <div className="floating-buttons">
                {/* Document Upload/Scan Button */}
                <div 
                  className="floating-button upload"
                  onClick={() => setIsSidebarOpen(true)}
                  title="डॉक्यूमेंट अपलोड/स्कैन करें"
                >
                  📄
                </div>
                
                {/* Document List Button */}
                <div 
                  className="floating-button list"
                  onClick={() => setIsDocumentListOpen(true)}
                  title="डॉक्यूमेंट लिस्ट देखें"
                >
                  📋
                </div>
              </div>
            )}
            
            <Footer />
          </div>
        </SnackbarProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
