import express from 'express';
import puppeteer from 'puppeteer';
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Generate modern INVOICE PDF (same look as Quotation)
router.post('/generate-pdf', async (req, res) => {
  try {
    const { invoiceData } = req.body;

    // Resolve logo (embed as base64 for reliability in headless)
    let logoUrl = invoiceData?.company?.logo || '';
    try {
      if (!logoUrl) {
        const candidates = [
          path.resolve(process.cwd(), 'client/public/icons/adroit.png'),
          path.resolve(process.cwd(), 'client/public/adroit.png'),
          path.resolve(process.cwd(), '../client/public/icons/adroit.png'),
          path.resolve(process.cwd(), '../client/public/adroit.png')
        ];
        const filePath = candidates.find(p => fs.existsSync(p)) || null;
        if (filePath) {
          const buf = fs.readFileSync(filePath);
          const b64 = Buffer.from(buf).toString('base64');
          logoUrl = `data:image/png;base64,${b64}`;
        }
      }
    } catch {}

    // Derive totals and GST from items
    const items = Array.isArray(invoiceData?.items) ? invoiceData.items : [];
    let subtotal = 0;
    let totalGst = 0;
    const gstBreakdownMap = new Map(); // rate -> { gst, cgst, sgst }
    const rows = items.map((it, idx) => {
      const qty = Number(it?.quantity) || 0;
      const rate = Number(it?.rate || it?.unitPrice || it?.price) || 0;
      const amount = Number(it?.amount) || (qty * rate);
      const gstRate = it?.gst?.rate != null ? Number(it.gst.rate) : Number(invoiceData?.gstRate || 0);
      const gstAmt = (amount * gstRate) / 100;
      subtotal += amount;
      totalGst += gstAmt;
      // accumulate breakdown
      const prev = gstBreakdownMap.get(gstRate) || { gst: 0, cgst: 0, sgst: 0 };
      prev.gst += gstAmt; prev.cgst += gstAmt / 2; prev.sgst += gstAmt / 2;
      gstBreakdownMap.set(gstRate, prev);
      return { idx: idx + 1, desc: it.description || it.name || it.itemName || 'Item', hsn: it.hsn || it.hsnSac || '', qty, unit: it.unit || 'Nos', rate, amount, gstRate, total: amount + gstAmt };
    });
    const grandTotal = subtotal; // Display-only: GST is already included above; summary is just a breakdown

    // Amount-in-words (Indian numbering)
    const numberToWordsIndian = (num) => {
      try {
        num = Math.round(Number(num) || 0);
        if (num === 0) return 'Zero Rupees Only';
        const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const units = [
          { div: 10000000, name: 'Crore' },
          { div: 100000, name: 'Lakh' },
          { div: 1000, name: 'Thousand' },
          { div: 100, name: 'Hundred' },
        ];
        const two = (n) => n < 20 ? a[n] : b[Math.floor(n/10)] + (n%10 ? ' ' + a[n%10] : '');
        let n = num; let words = '';
        for (const u of units) {
          if (n >= u.div) {
            const d = Math.floor(n / u.div);
            words += (words ? ' ' : '') + (d >= 100 ? (a[Math.floor(d/100)] + ' Hundred ' + two(d%100)) : two(d)) + ' ' + u.name;
            n = n % u.div;
          }
        }
        if (n > 0) words += (words ? ' ' : '') + two(n);
        return words.trim() + ' Rupees Only';
      } catch { return 'Rupees Only'; }
    };
    const amountInWords = numberToWordsIndian(grandTotal);

    const netPayable = subtotal + totalGst;

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8" />
      <title>Invoice - ${invoiceData?.invoiceNumber || ''}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 10px; background: #fff; font-size: 11px; }
        .container { width: 100%; max-width: 800px; margin: 0 auto; padding-bottom: 8mm; }
        .top-header { display: flex; align-items: center; gap: 10px; }
        .logo-box { width: 70px; height: 48px; border-radius: 6px; border: 1px solid #e0e0e0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
        .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
        .logo-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555; font-size: 12px; }
        .title-banner { flex: 1; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #fff; border-radius: 8px; }
        .title-banner h1 { margin: 0; font-size: 18px; letter-spacing: .5px; }
        .title-banner p { margin: 2px 0 0; font-size: 11px; opacity: .95; }

        .cards { display: flex; gap: 8px; margin: 10px 0; }
        /* FROM/TO top boxes */
        .info-section { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; margin-bottom: 12px; }
        .company-info, .customer-info { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; background: #fafbff; }
        .info-title { font-weight: 700; font-size: 11px; color: #333; margin-bottom: 8px; letter-spacing: .3px; }
        .company-info div, .customer-info div { font-size: 11px; line-height: 1.35; white-space: pre-line; word-break: break-word; }
        .card { flex: 1; border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; }
        .card h3 { margin: 0 0 4px; font-size: 11px; color: #333; border-bottom: 1px solid #eee; padding-bottom: 3px; }
        .card p { margin: 2px 0; font-size: 11px; }

        .detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #f8f9fa; padding: 8px; border-radius: 8px; }
        .detail-grid div { font-size: 11px; }

        table { width: 100%; border-collapse: collapse; margin-top: 10px; table-layout: fixed; border-radius: 6px; overflow: hidden; }
        th, td { border: 1px solid #e6e6e6; padding: 5px; font-size: 11px; }
        th { background: #f5f5f5; text-align: center; }
        tbody tr:nth-child(even) { background: #fafafa; }
        td:nth-child(1) { text-align: center; width: 6%; }
        td:nth-child(2) { text-align: left; width: 40%; }
        td:nth-child(3) { text-align: center; width: 10%; }
        td:nth-child(4) { text-align: center; width: 8%; }
        td:nth-child(5) { text-align: center; width: 10%; }
        td:nth-child(6) { text-align: right; width: 12%; }
        td:nth-child(7) { text-align: center; width: 8%; }
        td:nth-child(8) { text-align: right; width: 12%; }

        .totals { background: #e9f3ff; padding: 8px; border-radius: 8px; margin-top: 10px; border: 1px solid #d6e9ff; }
        .row { display: flex; justify-content: space-between; padding: 2px 0; font-size: 11px; }
        .grand { border-top: 2px solid #1976d2; font-weight: bold; font-size: 14px; color: #1976d2; margin-top: 3px; padding-top: 3px; }
        .totals h3 { margin: 0 0 6px 0; color: #1976d2; font-size: 13px; }
        .net { display:flex; justify-content: space-between; padding-top: 4px; font-weight: 600; color:#2e7d32; }

        .footer-note { position: fixed; left: 0; right: 0; bottom: 6mm; width: 100%; text-align: center; font-size: 11px; color: #666; margin: 0; }
        .payto { background: #fffbe6; border: 1px solid #ffe58f; border-radius: 8px; padding: 8px; margin-top: 8px; }
        .payto, .payto div { font-size: 11px; }
        .payto h4 { margin: 0 0 4px 0; color: #856404; font-size: 12px; }
        .words { margin-top: 4px; font-weight: bold; font-size: 11px; }
        .signatures { display: flex; justify-content: space-between; margin-top: 10px; align-items: flex-end; }
        .sig-box { width: 45%; }
        .sig-line { border-top: 1px solid #999; height: 1px; margin-top: 20px; }
        .sig-label { margin-top: 4px; font-size: 11px; color: #333; }
        .stamp { border: 2px dashed #999; height: 60px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #777; font-size: 11px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="top-header">
          <div class="logo-box">
            ${logoUrl ? `<img src="${logoUrl}" alt="Logo" />` : `<div class="logo-fallback">${(invoiceData?.company?.name || 'LOGO').split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()}</div>`}
          </div>
          <div class="title-banner">
            <h1>INVOICE</h1>
            <p>Clean Energy Solutions for Your Home</p>
          </div>
        </div>

        <div class="info-section">
          <div class="company-info">
            <div class="info-title">FROM:</div>
            <div><strong>${invoiceData?.company?.name || 'N/A'}</strong></div>
            <div>${invoiceData?.company?.address || 'N/A'}</div>
            <div>Phone: ${invoiceData?.company?.phone || 'N/A'}</div>
            <div>Email: ${invoiceData?.company?.email || 'N/A'}</div>
            <div>GST: ${invoiceData?.company?.gst || 'N/A'}</div>
          </div>
          <div class="customer-info">
            <div class="info-title">TO:</div>
            <div><strong>${invoiceData?.customer?.name || 'N/A'}</strong></div>
            <div>${invoiceData?.customer?.address || 'N/A'}</div>
            <div>Phone: ${invoiceData?.customer?.phone || 'N/A'}</div>
            <div>Email: ${invoiceData?.customer?.email || 'N/A'}</div>
          </div>
        </div>

        <div class="detail-grid" style="margin-top:12px;">
          <div><strong>Invoice No:</strong> ${invoiceData?.invoiceNumber || 'N/A'}</div>
          <div><strong>Date:</strong> ${invoiceData?.date ? new Date(invoiceData.date).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN')}</div>
          <div><strong>Payment Terms:</strong> ${invoiceData?.paymentTerms || 'N/A'}</div>
        </div>

        <h3 style="margin: 14px 0 8px 0;">Items</h3>
        <table>
          <thead>
            <tr>
              <th>Sl</th>
              <th>Description</th>
              <th>HSN/SAC</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
              <th>GST %</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map(r => `
              <tr>
                <td>${r.idx}</td>
                <td>${r.desc}</td>
                <td>${r.hsn}</td>
                <td>${r.qty} ${r.unit}</td>
                <td>₹${r.rate.toLocaleString()}</td>
                <td style="text-align:right;">₹${r.amount.toLocaleString()}</td>
                <td>${(r.gstRate || 0).toFixed(0)}%</td>
                <td style="text-align:right;">₹${r.total.toLocaleString()}</td>
              </tr>`).join('') : `
              <tr><td colspan="8" style="text-align:center;color:#666;">No items</td></tr>`}
          </tbody>
        </table>

        <div class="totals">
          <h3>Pricing Summary</h3>
          <div class="row"><span>Sub Total:</span><span>₹${Math.round(subtotal).toLocaleString()}</span></div>
          ${Array.from(gstBreakdownMap.entries())
              .filter(([, vals]) => (vals.cgst + vals.sgst) > 0)
              .sort((a,b)=>a[0]-b[0])
              .map(([rate, vals]) => `
            <div class=\"row\"><span>CGST@${(rate/2).toFixed(0)}%:</span><span>₹${Math.round(vals.cgst).toLocaleString()}</span></div>
            <div class=\"row\"><span>SGST@${(rate/2).toFixed(0)}%:</span><span>₹${Math.round(vals.sgst).toLocaleString()}</span></div>
          `).join('')}
          ${totalGst > 0 ? `<div class=\"row\"><span>Total GST:</span><span>₹${Math.round(totalGst).toLocaleString()}</span></div>` : ''}
          <div class="row grand"><span>GRAND TOTAL:</span><span>₹${Math.round(grandTotal).toLocaleString()}</span></div>
          <div class="net"><span>Net Payable (Incl. GST):</span><span>₹${Math.round(grandTotal).toLocaleString()}</span></div>
        </div>

        <div class="payto">
          <h4>Pay To:</h4>
          <div>Bank Name: ${invoiceData?.bankDetails?.bankName || '_________________'}</div>
          <div>Bank Account No: ${invoiceData?.bankDetails?.accountNumber || '_________________'}</div>
          <div>Bank IFSC: ${invoiceData?.bankDetails?.ifscCode || '_________________'}</div>
          <div>Account Holder: ${invoiceData?.bankDetails?.accountHolderName || '_________________'}</div>
          <div class="words">Invoice Amount in Words: ${amountInWords}</div>
        </div>

        <div class="signatures">
          <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-label">Customer Signatory</div>
          </div>
          <div class="sig-box" style="text-align:center;">
            <div class="stamp">Stamp Here</div>
            <div class="sig-label">Company Seal / Stamp</div>
          </div>
        </div>

        <div class="footer-note">If any queries, please contact: <strong>${invoiceData?.company?.phone || '+91'}</strong> | <strong>${invoiceData?.company?.email || 'N/A'}</strong><br/>
        <span style="font-size:10px;color:#9e9e9e;">This is a computer generated invoice. No signature required.</span></div>
      </div>
    </body>
    </html>`;

    let browser;
    try {
      const launchOptions = { headless: true, args: ['--no-sandbox','--disable-setuid-sandbox'] }
      try {
        if (process.platform === 'darwin') {
          const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
          launchOptions.executablePath = process.env.CHROMIUM_PATH || macChrome
        } else if (process.env.CHROMIUM_PATH) {
          launchOptions.executablePath = process.env.CHROMIUM_PATH
        }
      } catch(_) {}

      browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();
      await page.setViewport({ width: 1200, height: 800 });
      await page.setContent(htmlContent, { waitUntil: ['networkidle0','domcontentloaded'], timeout: 60000 });
      const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true, margin: { top: '8mm', right: '8mm', bottom: '8mm', left: '8mm' } });

      if (!pdfBuffer || pdfBuffer.length < 1000) {
        throw new Error('Generated PDF seems empty. Please verify data and fonts.');
      }

      res.status(200);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Invoice_${invoiceData?.invoiceNumber || 'INV'}.pdf"`);
      res.setHeader('Content-Length', Buffer.byteLength(pdfBuffer));
      res.end(pdfBuffer);
    } catch (puppeteerErr) {
      // Fallback to simple PDF via PDFKit so user still gets a file
      console.error('Puppeteer failed, falling back to PDFKit:', puppeteerErr?.message)
      res.status(200)
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="Invoice_${invoiceData?.invoiceNumber || 'INV'}.pdf"`);
      const doc = new PDFDocument({ margin: 36 });
      doc.pipe(res);
      doc.fontSize(16).text(`INVOICE ${invoiceData?.invoiceNumber || ''}`, { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(`Date: ${invoiceData?.date ? new Date(invoiceData.date).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN')}`);
      doc.text(`From: ${invoiceData?.company?.name || ''}`);
      doc.text(`To: ${invoiceData?.customer?.name || ''}`);
      doc.moveDown();
      doc.text('Items:');
      (items || []).forEach((it, idx) => {
        const qty = Number(it?.quantity) || 0;
        const rate = Number(it?.rate || it?.unitPrice || it?.price) || 0;
        const amount = Number(it?.amount) || (qty * rate);
        doc.text(`${idx + 1}. ${it.description || it.name || 'Item'} | Qty: ${qty} | Rate: ${rate} | Amount: ${amount}`)
      })
      doc.moveDown();
      doc.text(`Subtotal: ${Math.round(subtotal)}`);
      doc.text(`Total GST: ${Math.round(totalGst)}`);
      doc.text(`Grand Total: ${Math.round(grandTotal)}`);
      doc.end();
      return;
    } finally {
      if (browser) await browser.close();
    }
  } catch (err) {
    console.error('Invoice PDF generation error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate invoice PDF', error: err?.message });
  }
})
;

export default router;
