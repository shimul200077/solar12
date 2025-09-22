import moment from 'moment'

const emailTemplate = (invoice) => {
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Tax Invoice from ${invoice.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Arial', sans-serif; background: #f8f9fa; padding: 20px; }
            .email-container { max-width: 800px; margin: 0 auto; background: white; box-shadow: 0 0 15px rgba(0,0,0,0.1); border-radius: 10px; overflow: hidden; }
            
            /* Blue Header matching invoice */
            .email-header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
            .email-header h1 { font-size: 32px; font-weight: bold; margin-bottom: 8px; }
            .company-name { font-size: 18px; font-weight: normal; opacity: 0.9; }
            
            /* Content Section */
            .email-content { padding: 40px 30px; }
            .greeting { font-size: 18px; color: #333; margin-bottom: 20px; }
            .message { font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 30px; }
            
            /* Invoice Details Card */
            .invoice-card { background: #f8f9fa; border-radius: 10px; padding: 25px; margin: 25px 0; border-left: 4px solid #667eea; }
            .card-title { font-size: 18px; font-weight: bold; color: #333; margin-bottom: 20px; display: flex; align-items: center; }
            .card-title::before { content: "📄"; margin-right: 10px; font-size: 20px; }
            
            .invoice-details { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
            .detail-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e9ecef; }
            .detail-label { font-weight: bold; color: #333; }
            .detail-value { color: #666; }
            
            /* Amount Highlight */
            .amount-highlight { background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 20px; border-radius: 10px; text-align: center; margin: 25px 0; }
            .amount-label { font-size: 14px; opacity: 0.9; margin-bottom: 5px; }
            .amount-value { font-size: 28px; font-weight: bold; }
            
            /* Attachment Notice */
            .attachment-notice { background: #e7f3ff; border: 1px solid #b3d9ff; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center; }
            .attachment-notice::before { content: "📎"; font-size: 24px; margin-right: 10px; }
            .attachment-text { font-size: 16px; font-weight: bold; color: #0066cc; }
            
            /* Action Button */
            .action-button { display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; transition: transform 0.2s; }
            .action-button:hover { transform: translateY(-2px); }
            
            /* Footer */
            .email-footer { background: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef; }
            .footer-text { color: #666; font-size: 14px; line-height: 1.5; }
            .company-info { margin-top: 15px; font-size: 12px; color: #999; }
            
            /* Responsive */
            @media (max-width: 600px) {
                .invoice-details { grid-template-columns: 1fr; }
                .email-content { padding: 20px; }
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <!-- Header matching invoice design -->
            <div class="email-header">
                <h1>TAX INVOICE</h1>
                <div class="company-name">${invoice.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
            </div>
            
            <!-- Email Content -->
            <div class="email-content">
                <div class="greeting">Dear ${invoice.buyerName || invoice.name || 'Valued Customer'},</div>
                
                <div class="message">
                    Thank you for choosing our solar energy solutions! We're pleased to provide you with your tax invoice. 
                    Your investment in renewable energy is contributing to a sustainable future.
                </div>
                
                <!-- Invoice Details Card -->
                <div class="invoice-card">
                    <div class="card-title">Invoice Summary</div>
                    
                    <div class="invoice-details">
                        <div class="detail-item">
                            <span class="detail-label">Invoice Number:</span>
                            <span class="detail-value">${invoice.invoiceNumber || invoice.id || 'ADR-11'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Date:</span>
                            <span class="detail-value">${invoice.invoiceDate || new Date().toLocaleDateString('en-GB')}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">Customer:</span>
                            <span class="detail-value">${invoice.buyerName || invoice.name || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">GST Number:</span>
                            <span class="detail-value">${invoice.companyGST || '27AABCA1234M1Z5'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Amount Highlight -->
                <div class="amount-highlight">
                    <div class="amount-label">Total Invoice Amount</div>
                    <div class="amount-value">₹${parseFloat(invoice.grandTotal || invoice.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                </div>
                
                <!-- Attachment Notice -->
                <div class="attachment-notice">
                    <div class="attachment-text">Complete PDF Invoice is attached to this email</div>
                </div>
                
                <div class="message">
                    The attached PDF contains detailed information including itemized charges, GST breakdown, 
                    bank details for payment, and terms & conditions. Please review the document carefully.
                </div>
                
                <!-- Bottom Layout with Amount in Words on Left and Company Stamp on Right -->
                <div style="display: flex; justify-content: space-between; margin: 30px 0; align-items: flex-start;">
                    <!-- Left Side - Amount in Words -->
                    <div style="flex: 1; margin-right: 40px;">
                        <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; border-left: 4px solid #667eea;">
                            <div style="font-weight: bold; margin-bottom: 10px; color: #333;">Invoice Amount in Words:</div>
                            <div style="font-size: 16px; color: #555; font-style: italic;">${invoice.amountInWords || 'Amount in words will appear here'}</div>
                        </div>
                        
                        <div style="margin-top: 20px;">
                            <div style="font-weight: bold; margin-bottom: 8px; color: #333;">Terms & Conditions:</div>
                            <div style="font-size: 14px; color: #666; line-height: 1.5;">${invoice.termsConditions || 'All disputes are subjected to Bareilly jurisdiction only.'}</div>
                        </div>
                        
                        <div style="margin-top: 20px;">
                            <a href="mailto:${invoice.companyEmail || 'shradha22899@gmail.com'}" class="action-button">Contact Support</a>
                        </div>
                    </div>
                    
                    <!-- Right Side - Company Stamp -->
                    <div style="width: 250px; text-align: center;">
                        <div style="border: 2px dashed #ccc; height: 120px; width: 200px; margin: 0 auto 15px auto; display: flex; align-items: center; justify-content: center; color: #999; font-size: 14px; background: #fafafa; border-radius: 8px;">
                            Company Seal<br>& Signature
                        </div>
                        <div style="font-weight: bold; font-size: 14px; color: #333;">Authorized Signatory</div>
                        <div style="font-size: 12px; color: #666; margin-top: 5px;">${invoice.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}</div>
                    </div>
                </div>
            </div>
            
            <!-- Footer -->
            <div class="email-footer">
                <div class="footer-text">
                    <strong>Thank you for your business!</strong><br>
                    This is an automated email from our billing system.
                </div>
                <div class="company-info">
                    ${invoice.companyName || 'ADROIT SOLAR ENERGY PVT. LTD.'}<br>
                    ${invoice.companyAddress || '123 Solar Street, Green Energy Complex'}<br>
                    ${invoice.companyCity || 'Mumbai, Maharashtra - 400001'}<br>
                    Email: ${invoice.companyEmail || 'shradha22899@gmail.com'} | Phone: ${invoice.companyPhone || '+91 98765 43210'}
                </div>
            </div>
        </div>
    </body>
    </html>
    `;
};

export default function (
    {
        dueDate,
        type,
        balanceDue,
        company,
        link,
        id,

    }) {

    return `
<!DOCTYPE html>
<html>
    <head>
       <style>
           html, body {
    margin: 0 auto;
    padding: 0;
}

.layout {
    background-color: #EEEEEE;
    font-family: "Roboto";
    width: 100%;
    color: #484b5b;
    padding: 20px 0;
}

.content {
    text-align: center;
    background-color: white;
    width: 75%;
    margin: 0 auto;
    padding: 25px;
}

.name {
    line-height: 20px;
    font-size: 24px;
    
}

.logo {
    width: 150px;
    margin: 0px auto;
}

hr {
  border: 0;
  clear:both;
  display:block;
  width: 96%;               
  background-color: #d1d1d1;
  height: 1px;
  margin-top: 20px;
}


.link-container {
  padding: 25px; 
  margin: 0 auto;
}

.invoice-link {
    padding: 18px 30px;
    background-color: #1a64db;
    width: 50%;
    margin: 0 auto;
    border-radius: 50px;
    border: none;
    color: white;
    font-size: 18px;
    text-decoration: none;
    
}

.address {
    text-align: center
}

.address p {
    line-height: 7px;
    font-size: 15px
}

.address h2 {
    font-size: 17px
}


.footer {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    
}

.footer-logo {
    width: 50px;
    margin: 20px auto;
    display: block
    
}

@media only screen and (max-width: 600px) {
  content {
    width: 100%;
  }

  invoice-link {
    width: 100%;
  }
}
       </style>
    </head>
    
    
    
    <body>
        <div class="layout">
        <div class="content">
            <img src=${company.logo} class="logo" />
            <h1 class="name">${company.businessName ? company.businessName : company.name}</h1>
            
              <hr>
              <div>
                  <p style="font-size: 18px">${Number(balanceDue) <= 0 ? 'Thank you for your business' : type} ${Number(balanceDue) != 0 ? 'for' : ''} <span style="font-weight: 700">${Number(balanceDue) <= 0 ? '' : balanceDue}</span> ${Number(balanceDue) <= 0 ? '' : `due by`} <span style="font-weight: 700">${Number(balanceDue) <= 0 ? '' : moment(dueDate).format("MMM Do YYYY")}</span></p>
              </div>
              
              <div class="link-container">
                  <a href=${link} class="invoice-link" style="color: white">
                  ${Number(balanceDue) <= 0 ? 'View Receipt' : `View ${type}`}
                  </a>
              </div>
              
              <p style="font-size: 14px; padding: 20px">#${id}</p>
              
              <div class="address">
                  <h2>${company.businessName}</h2>
                  <p>${company.phoneNumber}</p>
                  <p>${company.website ? company?.website : ''}</p>
                  
              </div>
        </div>
        
      <div class="footer">
          <a href="https://accountill.com">
          <img class="footer-logo" src="https://i.postimg.cc/hGZKzdkS/logo.png" alt="arc-invoice"/>
        </a>
      </div>
    <p style="text-align: center">Make beautiful invoice for free at accountill.com</p>
    </div>
    </body>
</html>`
        ;
};

export { emailTemplate };