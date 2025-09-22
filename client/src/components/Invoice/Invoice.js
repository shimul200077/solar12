import { useEffect, useMemo, useState } from 'react'
import { useHistory, useParams } from 'react-router-dom'
import api from '../../utils/api.js'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import styles from './Invoice.module.css'
const UNIT_OPTIONS = ['Pieces', 'KW', 'Meter', 'Nos', 'Kg', 'Ltr']

export default function NewInvoicePage() {
  const history = useHistory()
  const { id: invoiceId } = useParams()
  const isEditMode = Boolean(invoiceId)
  const [customers, setCustomers] = useState([])
  const [settings, setSettings] = useState(null)
  const [items, setItems] = useState([{ description: '', hsn: '', quantity: 0, rate: 0, unit: 'KW' }])
  const [bankDetails, setBankDetails] = useState({ bankName: '', accountNo: '', ifsc: '', holderName: '' })
  const [form, setForm] = useState({
    invoiceNumber: '',
    date: new Date().toISOString().slice(0, 10),
    buyer: '',
    consignee: '',
    destination: '',
    ewayBillNo: '',
    deliveryNote: '',
    suppliersRef: '',
    buyersOrderNo: '',
    buyersOrderDate: '',
    despatchDocNo: '',
    deliveryNoteDate: '',
    despatchThrough: '',
    modeOfPayment: 'AGAINST DELIVERY',
    otherReference: '',
    terms: '',
    receiverEmail: ''
  })
  const [gst, setGst] = useState({ cgstPercent: 0, sgstPercent: 0, igstPercent: 0 })
  const [companyDetails, setCompanyDetails] = useState({
    companyName: 'ADROIT SOLAR ENERGY PVT. LTD.',
    address: '123 Solar Street, Green Energy Complex',
    city: 'Mumbai, Maharashtra - 400001',
    email: 'shradha22899@gmail.com',
    phone: '+91 98765 43210',
    website: 'www.adroitsolar.com',
    gstin: '27AABCA1234M1Z5',
    state: 'Maharashtra',
    stateCode: '27'
  })
  const [showCompanyEdit, setShowCompanyEdit] = useState(false)
  const [showPreview, setShowPreview] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [originalInvoice, setOriginalInvoice] = useState(null)
  const [invoiceData, setInvoiceData] = useState(null)

  const loadCustomers = async () => {
    try {
      const clientResponse = await api.get('/clients')
      console.log('Full API Response:', clientResponse)
      
      // Handle different response structures
      let clientData = clientResponse.data;
      if (clientData && clientData.data) {
        clientData = clientData.data;
      } else if (clientData && clientData.clients) {
        clientData = clientData.clients;
      }
      
      console.log('Processed client data:', clientData)
      console.log('Is array?', Array.isArray(clientData))
      
      if (Array.isArray(clientData)) {
        console.log('Customer data structure:', clientData.map(c => ({ id: c._id, name: c.name, firstName: c.firstName, lastName: c.lastName, companyName: c.companyName })))
      }
      
      if (Array.isArray(clientData)) {
        console.log('Setting customers:', clientData)
        setCustomers([...clientData]) // Force re-render with spread operator
      } else {
        console.log('Data is not array, setting empty array')
        setCustomers([])
      }
    } catch (clientErr) {
      console.error('Failed to load clients:', clientErr)
      setCustomers([])
    }
  }

  // Load existing invoice data for edit mode
  const loadInvoiceData = async (id) => {
    try {
      setIsLoading(true)
      console.log('Loading invoice with ID:', id)
      
      // First check if this is a valid MongoDB ObjectId (allow some flexibility)
      if (!id || (id.length !== 24 && id.length !== 12)) {
        console.warn('Invoice ID format may be non-standard:', id)
        // Don't throw error, just log warning and continue
      }
      
      const response = await api.get(`/api/invoices/${id}`)
      console.log('Full API response:', response)
      console.log('Response data:', response.data)
      
      // Handle different response structures
      let invoice = null
      if (response.data && response.data.success && response.data.data) {
        invoice = response.data.data
      } else if (response.data && response.data._id) {
        invoice = response.data
      } else if (response.data) {
        // Try to find invoice in nested structure
        invoice = response.data.invoice || response.data.data || response.data
      }
      
      console.log('Extracted invoice data:', invoice)
      
      if (!invoice) {
        console.error('No invoice data found in response')
        throw new Error('Invoice not found or invalid response format')
      }
      
      // Check if we have a valid invoice object
      if (typeof invoice !== 'object') {
        console.error('Invoice is not an object:', typeof invoice, invoice)
        throw new Error('Invalid invoice data structure')
      }
      
      // Log the invoice structure for debugging
      console.log('Invoice object keys:', Object.keys(invoice))
      console.log('Invoice _id:', invoice._id)
      console.log('Invoice id:', invoice.id)
      
      setOriginalInvoice(invoice)
      setInvoiceData(invoice)
      
      // Populate form with existing data
      const formData = {
        invoiceNumber: invoice.invoiceNumber || '',
        date: invoice.date ? new Date(invoice.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        buyer: invoice.client?._id || invoice.client || '',
        consignee: invoice.consignee?._id || invoice.consignee || '',
        destination: invoice.destination || '',
        ewayBillNo: invoice.ewayBillNo || '',
        deliveryNote: invoice.deliveryNote || '',
        suppliersRef: invoice.suppliersRef || '',
        buyersOrderNo: invoice.buyersOrderNo || '',
        buyersOrderDate: invoice.buyersOrderDate || '',
        despatchDocNo: invoice.despatchDocNo || '',
        deliveryNoteDate: invoice.deliveryNoteDate || '',
        despatchThrough: invoice.despatchThrough || '',
        modeOfPayment: invoice.modeOfPayment || 'AGAINST DELIVERY',
        otherReference: invoice.otherReference || '',
        terms: invoice.notes || invoice.terms || '',
        receiverEmail: invoice.client?.email || invoice.receiverEmail || ''
      }
      
      console.log('Setting form data:', formData)
      setForm(formData)
      
      // Populate items
      if (invoice.items && Array.isArray(invoice.items) && invoice.items.length > 0) {
        const itemsData = invoice.items.map(item => ({
          description: item.description || item.itemName || '',
          hsn: item.hsn || '',
          quantity: item.quantity || 1,
          rate: item.rate || item.unitPrice || 0,
          unit: item.unit || 'KW',
          gst: item.gst || 0
        }))
        console.log('Setting items data:', itemsData)
        setItems(itemsData)
      } else {
        console.log('No items found in invoice, checking legacy format')
        console.log('Invoice items:', invoice.items)
      }
      
      // Calculate GST percentages from totals
      const subtotal = invoice.subtotal || 0
      if (subtotal > 0) {
        const gstData = {
          cgstPercent: subtotal > 0 ? ((invoice.cgst || 0) / subtotal) * 100 : 0,
          sgstPercent: subtotal > 0 ? ((invoice.sgst || 0) / subtotal) * 100 : 0,
          igstPercent: subtotal > 0 ? ((invoice.igst || 0) / subtotal) * 100 : 0
        }
        console.log('Setting GST data:', gstData)
        setGst(gstData)
      }
      
      // Populate bank details if available
      if (invoice.bankDetails) {
        console.log('Setting bank details:', invoice.bankDetails)
        setBankDetails(prevBank => {
          console.log('Previous bank details:', prevBank)
          return { ...prevBank, ...invoice.bankDetails }
        })
      } else {
        console.log('No bank details found in invoice')
      }
      
      // Force a re-render to ensure form updates
      setTimeout(() => {
        console.log('Current form state after timeout:', form)
        console.log('Current items state after timeout:', items)
        console.log('Current bank details after timeout:', bankDetails)
        
        // Force form field updates by directly setting values
        const invoiceNumberField = document.querySelector('input[name="invoiceNumber"]')
        const dateField = document.querySelector('input[type="date"]')
        
        if (invoiceNumberField && formData.invoiceNumber) {
          invoiceNumberField.value = formData.invoiceNumber
          console.log('Manually set invoice number:', formData.invoiceNumber)
        }
        
        if (dateField && formData.date) {
          dateField.value = formData.date
          console.log('Manually set date:', formData.date)
        }
      }, 500)
      
    } catch (error) {
      console.error('Failed to load invoice:', error)
      console.error('Error response:', error.response?.data)
      console.error('Error status:', error.response?.status)
      
      // Don't show alert for validation errors, just log them
      if (error.message.includes('Invalid invoice data structure') || 
          error.message.includes('Invalid invoice ID format')) {
        console.warn('Validation error:', error.message)
        // Continue with empty form instead of showing error
        return
      }
      
      if (error.response?.status === 404) {
        alert('Invoice not found. It may have been deleted or the ID is invalid.')
      } else if (error.response?.status === 500) {
        alert('Server error while loading invoice. Please try again.')
      } else {
        alert('Failed to load invoice data: ' + (error.response?.data?.message || error.message))
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    (async () => {
      try {
        // Load settings first
        const s = await api.get('/api/settings')
        setSettings(s.data)
        
        if (isEditMode && invoiceId) {
          // Load existing invoice data for editing
          await loadInvoiceData(invoiceId)
        } else {
          // Load next invoice number for new invoice
          const n = await api.get('/api/invoices/next-number/today')
          if (n?.data?.invoiceNumber) {
            setForm((f) => ({ ...f, invoiceNumber: n.data.invoiceNumber, date: n.data.date }))
          }
        }
      } catch (err) {
        console.error('Failed to load initial data:', err)
      }
    })()
    
    loadCustomers()
  }, [isEditMode, invoiceId])

  // Effect to populate form when invoice data is loaded
  useEffect(() => {
    if (invoiceData && isEditMode) {
      console.log('Populating form from invoiceData effect:', invoiceData)
      
      const formData = {
        invoiceNumber: invoiceData.invoiceNumber || '',
        date: invoiceData.date ? new Date(invoiceData.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        buyer: invoiceData.client?._id || invoiceData.client || '',
        consignee: invoiceData.consignee?._id || invoiceData.consignee || '',
        destination: invoiceData.destination || '',
        ewayBillNo: invoiceData.ewayBillNo || '',
        deliveryNote: invoiceData.deliveryNote || '',
        suppliersRef: invoiceData.suppliersRef || '',
        buyersOrderNo: invoiceData.buyersOrderNo || '',
        buyersOrderDate: invoiceData.buyersOrderDate || '',
        despatchDocNo: invoiceData.despatchDocNo || '',
        deliveryNoteDate: invoiceData.deliveryNoteDate || '',
        despatchThrough: invoiceData.despatchThrough || '',
        modeOfPayment: invoiceData.modeOfPayment || 'AGAINST DELIVERY',
        otherReference: invoiceData.otherReference || '',
        terms: invoiceData.notes || invoiceData.terms || '',
        receiverEmail: invoiceData.client?.email || invoiceData.receiverEmail || ''
      }
      
      console.log('Setting form in useEffect:', formData)
      setForm(formData)
      
      // Set items
      if (invoiceData.items && Array.isArray(invoiceData.items) && invoiceData.items.length > 0) {
        const itemsData = invoiceData.items.map(item => ({
          description: item.description || item.itemName || '',
          hsn: item.hsn || '',
          quantity: item.quantity || 1,
          rate: item.rate || item.unitPrice || 0,
          unit: item.unit || 'KW',
          gst: item.gst || 0
        }))
        console.log('Setting items in useEffect:', itemsData)
        setItems(itemsData)
      }
      
      // Set bank details
      if (invoiceData.bankDetails) {
        console.log('Setting bank details in useEffect:', invoiceData.bankDetails)
        setBankDetails(invoiceData.bankDetails)
      }
    }
  }, [invoiceData, isEditMode])

  // Auto-refresh customers when page becomes visible (user returns from adding customer)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadCustomers()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', loadCustomers)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', loadCustomers)
    }
  }, [])

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.rate || 0), 0)
    const cgst = (subtotal * Number(gst.cgstPercent || 0)) / 100
    const sgst = (subtotal * Number(gst.sgstPercent || 0)) / 100
    const igst = (subtotal * Number(gst.igstPercent || 0)) / 100
    const total = subtotal + cgst + sgst + igst
    return { subtotal, cgst, sgst, igst, total }
  }, [items, gst])

  const addItem = () => setItems([...items, { description: '', hsn: '', quantity: 1, rate: 0, unit: UNIT_OPTIONS[0] }])

  // Auto-save functionality
  const autoSave = async () => {
    if (!isEditMode || !invoiceId || isLoading) return
    
    try {
      const payload = {
        invoiceNumber: form.invoiceNumber,
        date: form.date,
        client: form.buyer,
        consignee: form.consignee,
        items: items.map(item => ({
          description: item.description,
          quantity: Number(item.quantity) || 1,
          rate: Number(item.rate) || 0,
          amount: (Number(item.quantity) || 1) * (Number(item.rate) || 0),
          hsn: item.hsn || '',
          unit: item.unit || 'Nos',
          gst: item.gst || 0
        })),
        subtotal: totals.subtotal,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        total: totals.total,
        notes: form.terms || '',
        terms: form.terms || '',
        bankDetails: bankDetails,
        companyDetails: companyDetails,
        receiverEmail: form.receiverEmail,
        dueDate: originalInvoice?.dueDate || new Date(new Date(form.date).getTime() + 30 * 24 * 60 * 60 * 1000),
        status: originalInvoice?.status || 'draft'
      }
      
      await api.put(`/api/invoices/${invoiceId}`, payload)
      console.log('Auto-saved invoice data')
    } catch (error) {
      console.error('Auto-save failed:', error)
    }
  }

  // Trigger auto-save when form data changes

  const save = async (e) => {
    e.preventDefault()
    
    // Validate required fields
    if (!form.buyer) {
      alert("Please select a buyer")
      return
    }
    
    if (!items.every(it => it.description?.trim())) {
      alert("Each item must have a description")
      return
    }
    
    if (!form.invoiceNumber) {
      alert("Please enter an invoice number")
      return
    }
    
    // Prepare payload with proper structure
    const payload = {
      invoiceNumber: form.invoiceNumber,
      date: form.date,
      client: form.buyer, // Use client instead of buyer for backend compatibility
      consignee: form.consignee,
      items: items.map(item => ({
        description: item.description,
        quantity: Number(item.quantity) || 1,
        rate: Number(item.rate) || 0,
        amount: (Number(item.quantity) || 1) * (Number(item.rate) || 0),
        hsn: item.hsn || '',
        unit: item.unit || 'Nos',
        gst: item.gst || 0
      })),
      subtotal: totals.subtotal,
      cgst: totals.cgst,
      sgst: totals.sgst,
      igst: totals.igst,
      total: totals.total,
      notes: form.terms || '',
      terms: form.terms || '',
      bankDetails: bankDetails,
      companyDetails: companyDetails,
      receiverEmail: form.receiverEmail,
      dueDate: originalInvoice?.dueDate || new Date(new Date(form.date).getTime() + 30 * 24 * 60 * 60 * 1000),
      status: originalInvoice?.status || 'draft'
    }
    
    console.log('Sending payload:', payload)
    
    try {
      let response
      if (isEditMode && invoiceId) {
        // Update existing invoice
        response = await api.put(`/api/invoices/${invoiceId}`, payload)
        alert('Invoice updated successfully! Invoice Number: ' + (response.data.data?.invoiceNumber || payload.invoiceNumber))
      } else {
        // Create new invoice
        response = await api.post('/api/invoices', payload)
        alert('Invoice saved successfully! Invoice Number: ' + (response.data.data?.invoiceNumber || payload.invoiceNumber))
      }
      
      console.log('Response:', response.data)
      // Navigate to invoice list page after successful submission
      history.push('/invoices')
    } catch (err) {
      console.error('Save error:', err.response?.data || err.message)
      const errorMsg = err.response?.data?.message || err.message || 'Unknown error'
      alert(`Failed to ${isEditMode ? 'update' : 'save'} invoice: ` + errorMsg)
    }
  }

  function numberToWords(num) {
    const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const g = ["", "Thousand", "Lakh", "Crore"]; // Indian system

    if (num === 0) return "Zero";

    function inWords(n) {
      if (n < 20) return a[n];
      if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? " " + a[n % 10] : "");
      if (n < 1000)
        return (
          a[Math.floor(n / 100)] +
          " Hundred" +
          (n % 100 ? " " + inWords(n % 100) : "")
        );
      return "";
    }

    let str = "";
    let i = 0;
    while (num > 0) {
      let rem = num % 1000;
      if (rem > 0) {
        str = inWords(rem) + " " + g[i] + " " + str;
      }
      num = Math.floor(num / 1000);
      i++;
    }
    return str.trim() + " Rupees Only";
  }

  // New: Server-side PDF generation to match Quotation style
  const serverDownloadPDF = async () => {
    try {
      const payload = {
        invoiceData: {
          invoiceNumber: form.invoiceNumber,
          date: form.date,
          company: {
            name: companyDetails.companyName,
            address: `${companyDetails.address}${companyDetails.city ? ', ' + companyDetails.city : ''}`,
            phone: companyDetails.phone,
            email: companyDetails.email,
            gst: companyDetails.gstin,
            logo: companyDetails.logo || undefined,
          },
          customer: {
            name: buyerData?.name || buyerData?.companyName || '',
            address: buyerData?.address || '',
            phone: buyerData?.phone || '',
            email: buyerData?.email || ''
          },
          items: items.map(item => ({
            description: item.description,
            quantity: Number(item.quantity) || 1,
            rate: Number(item.rate) || 0,
            amount: (Number(item.quantity) || 1) * (Number(item.rate) || 0),
            hsn: item.hsn || '',
            unit: item.unit || 'Nos',
            gst: { rate: Number(gst.cgstPercent || 0) + Number(gst.sgstPercent || 0) + Number(gst.igstPercent || 0) }
          })),
          subtotal: totals.subtotal,
          cgst: totals.cgst,
          sgst: totals.sgst,
          igst: totals.igst,
          grandTotal: totals.total,
          bankDetails,
          paymentTerms: form.terms || ''
        }
      }

      const resp = await api.post('/api/invoice-pdf/generate-pdf', payload, { responseType: 'blob' })
      const blob = new Blob([resp.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${form.invoiceNumber || 'Invoice'}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Server PDF download failed:', err)
      alert('Failed to generate PDF on server')
    }
  }

  const handleDownloadPDF = serverDownloadPDF

  // Print using the same server-generated PDF to ensure print matches download
  const serverPrintPDF = async () => {
    try {
      const payload = {
        invoiceData: {
          invoiceNumber: form.invoiceNumber,
          date: form.date,
          company: {
            name: companyDetails.companyName,
            address: `${companyDetails.address}${companyDetails.city ? ', ' + companyDetails.city : ''}`,
            phone: companyDetails.phone,
            email: companyDetails.email,
            gst: companyDetails.gstin,
            logo: companyDetails.logo || undefined,
          },
          customer: {
            name: buyerData?.name || buyerData?.companyName || '',
            address: buyerData?.address || '',
            phone: buyerData?.phone || '',
            email: buyerData?.email || ''
          },
          items: items.map(item => ({
            description: item.description,
            quantity: Number(item.quantity) || 1,
            rate: Number(item.rate) || 0,
            amount: (Number(item.quantity) || 1) * (Number(item.rate) || 0),
            hsn: item.hsn || '',
            unit: item.unit || 'Nos',
            gst: { rate: Number(gst.cgstPercent || 0) + Number(gst.sgstPercent || 0) + Number(gst.igstPercent || 0) }
          })),
          subtotal: totals.subtotal,
          cgst: totals.cgst,
          sgst: totals.sgst,
          igst: totals.igst,
          grandTotal: totals.total,
          bankDetails,
          paymentTerms: form.terms || ''
        }
      }

      const resp = await api.post('/api/invoice-pdf/generate-pdf', payload, { responseType: 'blob' })
      const blob = new Blob([resp.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const win = window.open(url, '_blank')
      // Slight delay to let the PDF viewer load before triggering print
      setTimeout(() => win?.print?.(), 500)
    } catch (err) {
      console.error('Server PDF print failed:', err)
      alert('Failed to open PDF for printing')
    }
  }

  const handleSendWhatsApp = async () => {
    try {
      // Generate PDF first
      const element = document.getElementById('invoice-preview')
      const canvas = await html2canvas(element)
      const imgData = canvas.toDataURL('image/png')
      
      const pdf = new jsPDF()
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      
      const ratio = Math.min(pageWidth / canvas.width, pageHeight / canvas.height)
      const w = canvas.width * ratio
      const h = canvas.height * ratio
      pdf.addImage(imgData, 'PNG', (pageWidth - w) / 2, 20, w, h)
      
      // Convert to blob
      const pdfBlob = pdf.output('blob')
      const formData = new FormData()
      formData.append('pdf', pdfBlob, `invoice-${form.invoiceNumber}.pdf`)
      formData.append('phone', buyerData?.phone || '')
      formData.append('message', `Invoice ${form.invoiceNumber} from Adroit Solar`)
      
      await api.post('/whatsapp/send-pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      alert('Invoice sent to WhatsApp successfully!')
    } catch (error) {
      console.error('WhatsApp send error:', error)
      alert('Failed to send to WhatsApp')
    }
  }

  const handleSendEmail = async () => {
    try {
      console.log('Starting email send...')
      console.log('Buyer data:', buyerData)
      console.log('Totals:', totals)
      
      // Validate required data
      if (!form.receiverEmail) {
        alert('Please enter an email address to send the invoice')
        return
      }
      
      if (!form.invoiceNumber) {
        alert('Please enter an invoice number')
        return
      }

      // Prepare invoice data similar to quotation format
      const invoiceData = {
        invoiceNumber: form.invoiceNumber,
        date: form.date,
        buyer: buyerData,
        consignee: consigneeData,
        company: companyDetails,
        items: form.items,
        subtotal: totals.subtotal,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        grandTotal: totals.total,
        bankDetails,
        terms: form.terms
      }

      const emailData = {
        to: form.receiverEmail,
        subject: `Tax Invoice ${form.invoiceNumber} - ${companyDetails.companyName}`,
        message: `Dear ${buyerData?.name || 'Valued Customer'},\n\nPlease find attached your tax invoice for recent purchase.\n\nThank you for choosing our services!\n\nBest regards,\n${companyDetails.companyName}`,
        invoiceData: {
          ...invoiceData,
          items: items.map(item => ({
            description: item.description,
            quantity: item.quantity,
            rate: item.rate,
            amount: item.quantity * item.rate,
            hsn: item.hsn,
            unit: item.unit
          }))
        },
        items: items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.quantity * item.rate,
          hsn: item.hsn,
          unit: item.unit
        })),
        subtotal: totals.subtotal,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        grandTotal: totals.total
      }

      console.log('Sending email data:', emailData)
      console.log('API base URL:', api.defaults.baseURL)
      const response = await api.post('/api/email/send-invoice', emailData)
      console.log('Email response:', response.data)
      alert('Invoice sent via email successfully!')
    } catch (error) {
      console.error('Email send error:', error)
      console.error('Error response:', error.response?.data)
      alert('Failed to send email: ' + (error.response?.data?.message || error.message))
    }
  }

  const handleSaveInvoice = async () => {
    try {
      const invoiceData = {
        ...form,
        companyDetails,
        buyerData,
        consigneeData,
        items: form.items,
        subtotal: form.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0),
        cgst: form.cgst,
        sgst: form.sgst,
        igst: form.igst,
        grandTotal: form.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0) + form.cgst + form.sgst + form.igst
      }
      
      await api.post('/invoices', invoiceData)
      alert('Invoice saved successfully!')
    } catch (error) {
      console.error('Save error:', error)
      alert('Failed to save invoice')
    }
  }

  const buyerData = Array.isArray(customers) ? customers.find(x => x._id === form.buyer) : null;
  const consigneeData = Array.isArray(customers) ? customers.find(x => x._id === form.consignee) : null;

  return (
    <div className={styles.invoicePage}>
        <div className={styles.header}>
          <h1>Billing Dashboard</h1>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button onClick={() => setShowPreview(!showPreview)}>
              {showPreview ? 'Hide Preview' : 'Show Preview'}
            </button>
            <button onClick={handleSendWhatsApp} style={{ backgroundColor: '#25D366', color: 'white' }}>
              Send to WhatsApp
            </button>
            <button onClick={handleSendEmail} style={{ backgroundColor: '#1976d2', color: 'white' }}>
              Send Email
            </button>
            <button onClick={handleDownloadPDF} style={{ backgroundColor: '#f44336', color: 'white' }}>
              Download PDF
            </button>
            <button onClick={serverPrintPDF} style={{ backgroundColor: '#6c757d', color: 'white' }}>
              Print PDF
            </button>
            <button onClick={handleSaveInvoice} style={{ backgroundColor: '#4caf50', color: 'white' }}>
              Save Invoice
            </button>
          </div>
        </div>

      <div className={styles.pageContent}>
        <h2>{isEditMode ? `Edit Invoice ${form.invoiceNumber}` : 'New Invoice'}</h2>
        {isLoading && <div style={{textAlign: 'center', padding: '20px'}}>Loading invoice data...</div>}
        <div className={styles.invoiceContainer}>
          {/* Form Container */}
          <div className={styles.invoiceFormContainer}>
            <form onSubmit={save} className={styles.invoiceForm}>
              <div className={styles.card}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label>Invoice No</label>
                    <input
                      value={form.invoiceNumber}
                      onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value.startsWith('ADR-') ? e.target.value : `ADR-${e.target.value}` })}
                      required
                    />
                  </div>
                  <div>
                    <label>Date</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Buyer and Consignee */}
              <div className={styles.card}>
                <h3>Customer Information</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label>Buyer (Who purchases)</label>
                    <select
                      value={form.buyer}
                      onChange={(e) => setForm({ ...form, buyer: e.target.value })}
                      required
                    >
                      <option value="">Select Buyer</option>
                      {Array.isArray(customers) && customers.length > 0 ? customers.map(c => {
                        const displayName = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.companyName || 'Unknown Customer';
                        return (
                          <option key={c._id} value={c._id}>{displayName}</option>
                        );
                      }) : <option disabled>No customers found</option>}
                    </select>
                  </div>

                  <div>
                    <label>Consignee (Who receives goods)</label>
                    <select
                      value={form.consignee}
                      onChange={(e) => setForm({ ...form, consignee: e.target.value })}
                    >
                      <option value="">Select Consignee (Optional)</option>
                      {Array.isArray(customers) && customers.length > 0 ? customers.map(c => {
                        const displayName = c.name || `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.companyName || 'Unknown Customer';
                        return (
                          <option key={c._id} value={c._id}>{displayName}</option>
                        );
                      }) : <option disabled>No customers found</option>}
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <button type="button" onClick={() => history.push('/clients')}>
                    Quick Add Customer
                  </button>
                  <button type="button" onClick={loadCustomers} style={{ marginLeft: 10 }}>
                    Refresh Customers
                  </button>
                  <div style={{ marginTop: 10, fontSize: 12, color: '#666' }}>
                    Debug: {Array.isArray(customers) ? `${customers.length} customers loaded` : 'Customers not array'}
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label>Email Address (for sending invoice)</label>
                  <input
                    type="email"
                    value={form.receiverEmail}
                    onChange={(e) => setForm({ ...form, receiverEmail: e.target.value })}
                    placeholder="Enter email address to send invoice"
                    style={{ width: '100%', padding: '8px', marginTop: '4px' }}
                  />
                </div>
              </div>

              {/* Company Details */}
              <div className={styles.card}>
                <div className={styles.sectionHeader}>
                  <h3>Company Details</h3>
                  <button type="button" onClick={() => setShowCompanyEdit(!showCompanyEdit)}>
                    {showCompanyEdit ? 'Hide Details' : '+ Edit Company Details'}
                  </button>
                </div>
                
                {showCompanyEdit && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                    <div>
                      <label>Company Name</label>
                      <input
                        value={companyDetails.companyName}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, companyName: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>Email</label>
                      <input
                        value={companyDetails.email}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>Phone</label>
                      <input
                        value={companyDetails.phone}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, phone: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>Website</label>
                      <input
                        value={companyDetails.website}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, website: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>Address</label>
                      <input
                        value={companyDetails.address}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, address: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>City</label>
                      <input
                        value={companyDetails.city}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, city: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>GSTIN/UIN</label>
                      <input
                        value={companyDetails.gstin}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, gstin: e.target.value })}
                      />
                    </div>
                    <div>
                      <label>State & Code</label>
                      <input
                        value={`${companyDetails.state}, Code: ${companyDetails.stateCode}`}
                        onChange={(e) => {
                          const [state, code] = e.target.value.split(', Code: ');
                          setCompanyDetails({ ...companyDetails, state: state || '', stateCode: code || '' });
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bank Details */}
              <div className={styles.card}>
                <h3>Bank Details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label>Bank Name</label>
                    <input
                      type="text"
                      value={bankDetails.bankName || ''}
                      onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                      placeholder="Enter Bank Name"
                    />
                  </div>

                  <div>
                    <label>Account Number</label>
                    <input
                      type="text"
                      value={bankDetails.accountNo || ''}
                      onChange={(e) => setBankDetails({ ...bankDetails, accountNo: e.target.value })}
                      placeholder="Enter Account Number"
                    />
                  </div>

                  <div>
                    <label>IFSC Code</label>
                    <input
                      type="text"
                      value={bankDetails.ifsc || ''}
                      onChange={(e) => setBankDetails({ ...bankDetails, ifsc: e.target.value })}
                      placeholder="Enter IFSC Code"
                    />
                  </div>

                  <div>
                    <label>Account Holder Name</label>
                    <input
                      type="text"
                      value={bankDetails.holderName || ''}
                      onChange={(e) => setBankDetails({ ...bankDetails, holderName: e.target.value })}
                      placeholder="Enter Account Holder Name"
                    />
                  </div>
                </div>
              </div>

              {/* Tax Information */}
              <div className={styles.card}>
                <h3>Tax Information</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                  <div>
                    <label>CGST %</label>
                    <input type="number" value={gst.cgstPercent} onChange={(e) => setGst({ ...gst, cgstPercent: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label>SGST %</label>
                    <input type="number" value={gst.sgstPercent} onChange={(e) => setGst({ ...gst, sgstPercent: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label>IGST %</label>
                    <input type="number" value={gst.igstPercent} onChange={(e) => setGst({ ...gst, igstPercent: Number(e.target.value) })} />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className={styles.card}>
                <div className={styles.sectionHeader}>
                  <h3>Items</h3>
                  <button type="button" onClick={addItem}>+ Add Item</button>
                </div>

                {/* Items Table Header */}
                <div className={styles.itemsTableHeader} style={{
                  display: 'grid',
                  gridTemplateColumns: '2fr 0.8fr 0.8fr 0.8fr 0.8fr 0.8fr 0.8fr',
                  gap: 8,
                  fontWeight: 'bold',
                }}>
                  <div>Description</div>
                  <div>HSN</div>
                  <div>Qty</div>
                  <div>Unit</div>
                  <div>Rate</div>
                  <div>GST %</div>
                  <div>Total</div>
                </div>

                {/* Items Table Body */}
                <div className={styles.itemsTableBody}>
                  {items.map((it, idx) => (
                    <div
                      key={idx}
                      className={styles.itemRow}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 0.8fr 0.8fr 0.8fr 0.8fr 0.8fr 0.8fr',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        placeholder="Description"
                        value={it.description}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].description = e.target.value;
                          setItems(copy);
                        }}
                      />
                      <input
                        placeholder="HSN"
                        value={it.hsn}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].hsn = e.target.value;
                          setItems(copy);
                        }}
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={it.quantity}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].quantity = Number(e.target.value);
                          setItems(copy);
                        }}
                      />
                      <select
                        value={it.unit}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].unit = e.target.value;
                          setItems(copy);
                        }}
                      >
                        {UNIT_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        placeholder="Rate"
                        value={it.rate}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].rate = Number(e.target.value);
                          setItems(copy);
                        }}
                      />
                      <input
                        type="number"
                        placeholder="GST %"
                        value={it.gst || ""}
                        onChange={(e) => {
                          const copy = [...items];
                          copy[idx].gst = Number(e.target.value);
                          setItems(copy);
                        }}
                      />
                      <div style={{ fontWeight: 'bold' }}>
                        ₹{((it.quantity || 0) * (it.rate || 0) * (1 + (it.gst || 0) / 100)).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terms */}
              <div className={styles.card}>
                <label>Terms of Delivery</label>
                <textarea
                  value={form.terms}
                  onChange={(e) => setForm({ ...form, terms: e.target.value })}
                  rows={3}
                  placeholder="Enter terms and conditions"
                />
              </div>

              {/* Totals Summary */}
              <div className={styles.totalsCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Subtotal:</span>
                  <span>₹{totals.subtotal.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>CGST:</span>
                  <span>₹{totals.cgst.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>SGST:</span>
                  <span>₹{totals.sgst.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>IGST:</span>
                  <span>₹{totals.igst.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: 18, borderTop: '1px solid #334155', paddingTop: 12, marginTop: 8 }}>
                  <span>Grand Total:</span>
                  <span>₹{totals.total.toFixed(2)}</span>
                </div>
                
                {/* Form Actions */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginTop: 20, padding: '20px 0' }}>
                  <button 
                    type="submit" 
                    disabled={isLoading}
                    style={{
                      background: isLoading ? '#ccc' : 'linear-gradient(45deg, #4CAF50 30%, #45a049 90%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 30px',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      cursor: isLoading ? 'not-allowed' : 'pointer',
                      boxShadow: '0 4px 8px rgba(76, 175, 80, 0.3)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => !isLoading && (e.target.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => !isLoading && (e.target.style.transform = 'translateY(0)')}
                  >
                    💾 {isEditMode ? 'Update Invoice' : 'Save Invoice'}
                  </button>
                  <button 
                    type="button" 
                    onClick={handleDownloadPDF}
                    style={{
                      background: 'linear-gradient(45deg, #2196F3 30%, #1976D2 90%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 30px',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      boxShadow: '0 4px 8px rgba(33, 150, 243, 0.3)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                    onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                  >
                    📄 Download PDF
                  </button>
                  <button 
                    type="button" 
                    onClick={() => window.print()}
                    style={{
                      background: 'linear-gradient(45deg, #FF9800 30%, #F57C00 90%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 30px',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      boxShadow: '0 4px 8px rgba(255, 152, 0, 0.3)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                    onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                  >
                    🖨️ Print
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Invoice Preview Container */}
          {showPreview && (
            <div className={styles.invoicePreviewContainer}>
              <div className={styles.card}>
                <h3>Invoice Preview</h3>
                <div style={{ overflowX: 'auto', background: 'white', borderRadius: 8, padding: 8 }}>
                  <div id="invoice-preview" className={styles.invoiceA4} style={{
                    fontFamily: "Arial, sans-serif",
                    padding: 20,
                    background: "#fff",
                    
                    border: "2px solid #000",
                    width: 794,
                    boxShadow: '0 10px 25px rgba(0,0,0,.1)',
                    color: '#000'
                  }}>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        borderBottom: "2px solid #000",
                        paddingBottom: 12,
                        marginBottom: 16,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start" }}>
                        {settings?.logo && (
                          <div style={{ marginRight: 16 }}>
                            <img
                              src={settings.logo}
                              alt="Company Logo"
                              style={{ height: 80, width: "auto" }}
                            />
                          </div>
                        )}
                        <div>
                          <div
                            className={styles.uppercase}
                            style={{ fontWeight: "bold", fontSize: 18 }}
                          >
                            {companyDetails.companyName}
                          </div>
                          <div>{companyDetails.address}</div>
                          <div>{companyDetails.city}</div>
                          <div>Email: {companyDetails.email}</div>
                          <div>Phone: {companyDetails.phone}</div>
                          <div>Website: {companyDetails.website}</div>
                          <div>GSTIN/UIN: {companyDetails.gstin}</div>
                          <div>
                            State Name: {companyDetails.state}, Code: {companyDetails.stateCode}
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: 22,
                            borderBottom: "2px solid #111",
                            display: "inline-block",
                            paddingBottom: 4,
                          }}
                        >
                          TAX INVOICE
                        </h2>
                      </div>
                    </div>

                    <table className={styles.invoiceMetaTable} style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
                      <tbody>
                        <tr>
                          <td><strong>Invoice No.</strong></td>
                          <td>{form.invoiceNumber}</td>
                          <td><strong>Date</strong></td>
                          <td>{new Date(form.date).toLocaleDateString()}</td>
                        </tr>
                      </tbody>
                    </table>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 30}}>
                      <div style={{ width: '48%' }} className={styles.invoiceBox}>
                        <div style={{ fontWeight: 'bold', borderBottom: '1px solid #000', marginBottom: 4 }}>
                          Consignee {consigneeData ? '' : '(Same as Buyer)'}
                        </div>
                        {(consigneeData || buyerData) && (
                          <div>
                            <div className={styles.uppercase} style={{ fontWeight: 'bold' }}>
                              {consigneeData ? consigneeData.name : buyerData?.name}
                            </div>
                            <div>{consigneeData ? consigneeData.address : buyerData?.address}</div>
                            <div>{consigneeData ? consigneeData.city : buyerData?.city}</div>
                            <div>GSTIN/UIN: {consigneeData ? consigneeData.gstin : buyerData?.gstin}</div>
                            <div>State: {consigneeData ? consigneeData.state : buyerData?.state}</div>
                          </div>
                        )}
                      </div>
                      <div style={{ width: '48%' }} className={styles.invoiceBox}>
                        <div style={{ fontWeight: 'bold', borderBottom: '1px solid #000', marginBottom: 4 }}>Buyer</div>
                        {buyerData && (
                          <div>
                            <div className={styles.uppercase} style={{ fontWeight: 'bold' }}>{buyerData.name}</div>
                            <div>{buyerData.address}</div>
                            <div>{buyerData.city}</div>
                            <div>GSTIN/UIN: {buyerData.gstin}</div>
                            <div>State: {buyerData.state}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        position: "relative",
                        fontFamily: "Arial, sans-serif",
                    marginBottom:"20px",
                        background: "#fff",
                      }}
                    >
                      {/* Watermark */}
                      {settings?.logo && (
                        <img
                          src={settings.logo}
                          alt="Watermark"
                          style={{
                            position: "absolute",
                            top: "55%",
                            left: "50%",
                            transform: "translate(-50%, -50%)",
                            opacity: 0.06,
                            maxWidth: '60%',
                            maxHeight: '60%'
                          }}
                        />
                      )}

                      {/* Invoice Table */}
                      <table
                        className={styles.invoiceTable}
                        style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16 }}
                      >
                        <thead>
                          <tr style={{ background: "#f2f2f2" }}>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>Sl</th>
                            <th style={{ border: "1px solid #000", padding: 6 }}>Description of Goods</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>HSN/SAC</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>Qty</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>Rate</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>Per</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>Amount</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>GST</th>
                            <th style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((it, i) => {
                            const baseAmount = (it.quantity || 0) * (it.rate || 0);
                            const gstRate = it.gst || 0;
                            const gstAmount = (baseAmount * gstRate) / 100;
                            const total = baseAmount + gstAmount;

                            return (
                              <tr key={i}>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>{i + 1}</td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "left" }}>
                                  <strong>{it.description}</strong>
                                </td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "left" }}>{it.hsn}</td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>
                                  {it.quantity} {it.unit}
                                </td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>
                                  {it.rate?.toFixed ? it.rate.toFixed(2) : it.rate}
                                </td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "center" }}>{it.unit}</td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>
                                  {baseAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                </td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>
                                  {gstAmount.toLocaleString("en-IN", { minimumFractionDigits: 2 })} ({gstRate}%)
                                </td>
                                <td style={{ border: "1px solid #000", padding: 6, textAlign: "right" }}>
                                  {total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      {/* Totals Table */}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginLeft: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <b>Pay To:</b>
                          <span></span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Bank Name:</span>
                          <span>{bankDetails.bankName || "_________________"}</span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Bank Account No:</span>
                          <span>{bankDetails.accountNo || "_________________"}</span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Bank IFSC:</span>
                          <span>{bankDetails.ifsc || "_________________"}</span>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>Account Holder:</span>
                          <span>{bankDetails.holderName || "_________________"}</span>
                        </div>
                      </div>

                      <table style={{ width: '40%', borderCollapse: 'collapse' }}>


                        <tbody>
                          <tr>
                            <td style={{ border: '1px solid #000', padding: 6 }}>Subtotal</td>
                            <td style={{ border: '1px solid #000', padding: 6, textAlign: 'right' }}>
                              {totals.subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                          <tr>
                            <td style={{ border: '1px solid #000', padding: 6 }}>CGST</td>
                            <td style={{ border: '1px solid #000', padding: 6, textAlign: 'right' }}>
                              {totals.cgst?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                          <tr>
                            <td style={{ border: '1px solid #000', padding: 6 }}>SGST</td>
                            <td style={{ border: '1px solid #000', padding: 6, textAlign: 'right' }}>
                              {totals.sgst?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                          <tr>
                            <td style={{ border: '1px solid #000', padding: 6 }}>IGST</td>
                            <td style={{ border: '1px solid #000', padding: 6, textAlign: 'right' }}>
                              {totals.igst?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                          <tr style={{ background: '#f2f2f2', fontWeight: 'bold' }}>
                            <td style={{ border: '1px solid #000', padding: 6 }}>Grand Total</td>
                            <td style={{ border: '1px solid #000', padding: 6, textAlign: 'right' }}>
                              {totals.total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>



                    </div>


                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      {/* Bank Details + Terms & Amount on the left */}
                      <div style={{ width: "50%", fontSize: 14, lineHeight: 1.6 }}>
                        {/* Bank Details */}


                        {/* Invoice Amount in Words */}
                        <div style={{ marginBottom: 20 }}>
                          <b>Invoice Amount In Words:</b> <br />
                          {numberToWords(Math.floor(totals.total))}
                        </div>

                        {/* Terms & Conditions */}

                      </div>


                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", width: "100%" }}>

                      {/* Terms & Conditions - Left */}
                      <div style={{ width: "45%", display: "flex", flexDirection: "column" }}>
                        <div style={{ marginTop: 40, marginBottom: 80 }}>
                          <div style={{ fontWeight: "bold", marginBottom: 8, fontSize: 14 }}>
                            Terms & Conditions:
                          </div>
                          <div style={{ fontSize: 12, lineHeight: 1.5, color: "#333" }}>
                            {form.terms || "All disputes are subjected to Bareilly jurisdiction only."}
                          </div>
                        </div>

                      </div>

                      {/* Company Stamp - Right */}
                      <div style={{ width: "45%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                        {settings?.stamp ? (
                          <img
                            src={settings.stamp}
                            alt="Company Stamp"
                            style={{ maxHeight: 80, marginBottom: 6 }}
                          />
                        ) : (
                          <div
                            style={{
                              height: 80,
                              width: "100%",
                              border: "1px dashed #aaa",
                              marginBottom: 6,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#aaa",
                              fontSize: 12,
                            }}
                          >
                            Stamp Here
                          </div>
                        )}
                        <div style={{ borderTop: "1px solid #000", paddingTop: 6, fontWeight: "bold", textAlign: "center" }}>
                          Company Seal / Stamp
                        </div>
                      </div>

                    </div>


                    <div style={{ textAlign: 'center', fontSize: 12, color: '#666', borderTop: '1px solid #ccc', paddingTop: 8, marginTop: 20 }}>
                      This is a Computer Generated Invoice
                    </div>
                  </div>
                </div>

                {/* Preview Actions */}
                <div className={styles.actionButtons} style={{ marginTop: 16 }}>
                  <button type="button" onClick={handleDownloadPDF}>Download PDF</button>
                  <button type="button" onClick={() => window.print()}>Print</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
