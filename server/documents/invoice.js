import moment from 'moment'

export default function (
   { name,
      address,
      phone,
      email,
      dueDate,
      date,
      id,
      notes,
      subTotal,
      type,
      vat,
      total,
      items,
      status,
      totalAmountReceived,
      balanceDue,
      company,
   }) {
    const today = new Date();
    const itemsHtml = items?.map(item => `
        <tr>
            <td style="text-align: center;">${item.itemName || item.name}</td>
            <td style="text-align: center;">${item.unitPrice || item.price}</td>
            <td style="text-align: center;">${item.quantity}</td>
            <td style="text-align: center;">${item.rate || item.unitPrice || item.price}</td>
            <td style="text-align: center;">${item.amount || (item.quantity * (item.unitPrice || item.price))}</td>
            <td style="text-align: center;">${item.cgst || 0}</td>
            <td style="text-align: center;">${item.sgst || 0}</td>
            <td style="text-align: center;">${item.igst || 0}</td>
            <td style="text-align: center;">${item.total || item.amount || (item.quantity * (item.unitPrice || item.price))}</td>
        </tr>
    `).join('') || '';

return `<!DOCTYPE html>
<html>
<head>
<style>
body {
    margin: 0;
    padding: 0;
    font-family: Arial, sans-serif;
    font-size: 12px;
    line-height: 1.4;
}

.invoice-container {
    width: 100%;
    margin: 0;
    padding: 0;
}

/* Top header to match quotation style */
.top-header { display: flex; align-items: center; gap: 12px; padding: 12px 16px; }
.logo-box { width: 78px; height: 54px; border-radius: 8px; border: 1px solid #e0e0e0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
.logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
.logo-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555; font-size: 14px; }
.title-banner { flex: 1; text-align: center; padding: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px; }
.title-banner h1 { margin: 0; font-size: 22px; letter-spacing: 0.5px; }
.title-banner p { margin: 4px 0 0 0; font-size: 12px; opacity: 0.95; }

.logo-section {
    flex: 1;
}

.logo {
    width: 80px;
    height: 80px;
}

.company-info {
    flex: 2;
    text-align: center;
}

.company-name {
    font-size: 24px;
    font-weight: bold;
    margin: 0;
    color: #000;
}

.company-tagline {
    font-size: 10px;
    margin: 2px 0;
    color: #666;
}

.company-website {
    font-size: 10px;
    color: #0066cc;
    text-decoration: underline;
}

.invoice-title {
    flex: 1;
    text-align: right;
}

.invoice-title h1 {
    font-size: 28px;
    font-weight: bold;
    margin: 0;
    padding: 10px 20px;
    background-color: #f0f0f0;
}

.invoice-details {
    display: flex;
}

.left-section, .right-section {
    flex: 1;
    padding: 15px;
}

.detail-row {
    display: flex;
    margin-bottom: 5px;
}

.detail-label {
    font-weight: bold;
    min-width: 120px;
}

.billing-section {
    display: flex;
    min-height: 120px;
}

.bill-to, .ship-to {
    flex: 1;
    padding: 15px;
}

.section-title {
    font-weight: bold;
    margin-bottom: 10px;
    text-decoration: underline;
}

.items-table {
    width: 100%;
    border-collapse: collapse;
    margin: 0;
}

.items-table th {
    background-color: #f0f0f0;
    padding: 8px 4px;
    text-align: center;
    font-weight: bold;
    font-size: 10px;
}

.items-table td {
    padding: 8px 4px;
    text-align: center;
    font-size: 11px;
}

.totals-section {
    display: flex;
}

.bank-details {
    flex: 1;
    padding: 15px;
}

.amount-details {
    flex: 1;
    padding: 15px;
}

.amount-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 5px;
    padding: 2px 0;
}

.amount-row.total {
    font-weight: bold;
    margin-top: 10px;
    padding: 5px 0;
}

.footer-section {
    padding: 15px;
}

.terms-conditions {
    margin-bottom: 15px;
}

.signature-section {
    display: flex;
    justify-content: space-between;
    margin-top: 30px;
}

.signature-box {
    text-align: center;
    width: 200px;
}

.signature-line {
    margin-top: 40px;
    padding-top: 5px;
}
</style>
</head>
<body>
<div class="invoice-container">
    <!-- Top header: Logo + Gradient Banner with INVOICE title (matching quotation) -->
    <div class="top-header">
        <div class="logo-box">
            ${company?.logo ? `<img src="${company.logo}" alt="Logo" />` : `<div class="logo-fallback">${(company?.businessName || company?.name || 'LOGO').split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()}</div>`}
        </div>
        <div class="title-banner">
            <h1>INVOICE</h1>
            <p>Clean Energy Solutions for Your Home</p>
        </div>
    </div>

    <!-- Invoice Details Section -->
    <div class="invoice-details">
        <div class="left-section">
            <div class="detail-row">
                <span class="detail-label">Invoice No.:</span>
                <span>MXP-INV-${id || '000001'}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Invoice Date:</span>
                <span>${moment(date).format('DD.MM.YYYY') || moment().format('DD.MM.YYYY')}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">GST No.:</span>
                <span>${company?.gstNumber || '27AABCM1234A1Z5'}</span>
            </div>
        </div>
        <div class="right-section">
            <div class="detail-row">
                <span class="detail-label">Transportation Mode:</span>
                <span>Road</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Vehicle Number:</span>
                <span>-</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Date of Supply:</span>
                <span>${moment(date).format('DD.MM.YYYY') || moment().format('DD.MM.YYYY')}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Place of Supply:</span>
                <span>Pune</span>
            </div>
        </div>
    </div>

    <!-- Billing Section -->
    <div class="billing-section">
        <div class="bill-to">
            <div class="section-title">Details of Receiver (Billed to)</div>
            <div><strong>Name:</strong> ${name || 'Rajendra Jape Shikshan Prasarak Mandal'}</div>
            <div><strong>Address:</strong> ${address || 'Opp. Anganwadi Complex, Near Dattmandir Mandir, Lohegaon, Bhosari, Pune - 411 39'}</div>
            <div><strong>GSTIN:</strong> ${company?.gstNumber || '27AABCM1234A1Z5'}</div>
            <div><strong>State Code:</strong> 27 Maharashtra</div>
        </div>
        <div class="ship-to">
            <div class="section-title">Details of Consignee (Shipped to)</div>
            <div>Same as above</div>
        </div>
    </div>

    <!-- Items Table -->
    <table class="items-table">
        <thead>
            <tr>
                <th rowspan="2">Sr. No.</th>
                <th rowspan="2">Name of Product / Service</th>
                <th rowspan="2">HSN/SAC</th>
                <th rowspan="2">Qty</th>
                <th rowspan="2">Rate</th>
                <th rowspan="2">Amount</th>
                <th colspan="3">Taxable Value</th>
                <th rowspan="2">Total</th>
            </tr>
            <tr>
                <th>CGST<br/>Rate</th>
                <th>SGST<br/>Rate</th>
                <th>IGST<br/>Rate</th>
            </tr>
        </thead>
        <tbody>
            ${items?.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${item.itemName || item.name || 'Solar Panel'}</td>
                    <td>${item.hsn || '85414011'}</td>
                    <td>${item.quantity || 1}</td>
                    <td>${item.unitPrice || item.rate || item.price || 0}</td>
                    <td>${item.amount || (item.quantity * (item.unitPrice || item.rate || item.price)) || 0}</td>
                    <td>${item.cgst || '9%'}</td>
                    <td>${item.sgst || '9%'}</td>
                    <td>${item.igst || '0%'}</td>
                    <td>${item.total || item.amount || (item.quantity * (item.unitPrice || item.rate || item.price)) || 0}</td>
                </tr>
            `).join('') || `
                <tr>
                    <td>1</td>
                    <td>10.25 Solar Panel</td>
                    <td>85414011</td>
                    <td>1</td>
                    <td>175000</td>
                    <td>175000</td>
                    <td>9</td>
                    <td>9</td>
                    <td>0</td>
                    <td>207500</td>
                </tr>
            `}
        </tbody>
    </table>

    <!-- Totals Section -->
    <div class="totals-section">
        <div class="bank-details">
            <div style="font-weight: bold; margin-bottom: 10px;">Bank Details</div>
            <div><strong>Bank Name:</strong> ${company?.bankName || 'Bank Of India'}</div>
            <div><strong>Bank Account No.:</strong> ${company?.accountNumber || '901030110000547'}</div>
            <div><strong>Bank Branch:</strong> ${company?.bankBranch || 'Pune'}</div>
            <div><strong>Bank IFSC:</strong> ${company?.ifscCode || 'BKID0009010'}</div>
            
            <div style="margin-top: 20px;">
                <div style="font-weight: bold;">Terms and Conditions:</div>
                <div style="font-size: 10px; margin-top: 5px;">
                    1. All above bill is as per subject to Pune Jurisdiction.<br/>
                    2. All disputes are subject to Pune Jurisdiction only.<br/>
                    3. E. & O.E.<br/>
                    4. Delivery Challan
                </div>
            </div>
        </div>
        <div class="amount-details">
            <div class="amount-row">
                <span>Total Invoice Amount in Words:</span>
                <span></span>
            </div>
            <div class="amount-row">
                <span>Two Lakh Seven Thousand Five Hundred Only</span>
                <span></span>
            </div>
            <div style="margin-top: 20px;">
                <div class="amount-row">
                    <span>Total Amount Before Tax:</span>
                    <span>₹ ${subTotal || '175000'}</span>
                </div>
                <div class="amount-row">
                    <span>Add: CGST:</span>
                    <span>₹ ${Math.round((subTotal || 175000) * 0.09)}</span>
                </div>
                <div class="amount-row">
                    <span>Add: SGST:</span>
                    <span>₹ ${Math.round((subTotal || 175000) * 0.09)}</span>
                </div>
                <div class="amount-row">
                    <span>Add: IGST:</span>
                    <span>₹ 0</span>
                </div>
                <div class="amount-row">
                    <span>Tax Amount - GST:</span>
                    <span>₹ ${Math.round((subTotal || 175000) * 0.18)}</span>
                </div>
                <div class="amount-row total">
                    <span><strong>Total Amount After Tax:</strong></span>
                    <span><strong>₹ ${total || '207500'}</strong></span>
                </div>
            </div>
        </div>
    </div>

    <!-- Footer Section -->
    <div class="footer-section">
        <div style="text-align: center; margin-bottom: 20px;">
            <strong>For ${company?.businessName || company?.name || 'MxPower Solar Pvt. Ltd.'}</strong>
        </div>
        <div class="signature-section">
            <div class="signature-box">
                <div class="signature-line">Customer Signature</div>
            </div>
            <div class="signature-box">
                <div class="signature-line">Authorised Signatory</div>
            </div>
        </div>
    </div>
</div>
</body>
</html>
`
;};