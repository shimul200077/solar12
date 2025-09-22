import express from 'express';
import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
const router = express.Router();

router.post('/generate-pdf', async (req, res) => {
    try {
        const {
            quotationData
        } = req.body;


        let logoUrl = quotationData?.company?.logo || '';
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
        } catch { }

        // Derive totals and slab-wise GST from items (supports mixed GST slabs)
        const items = Array.isArray(quotationData?.equipment) ? quotationData.equipment : [];
        let equipmentTotal = 0;
        const gstBreakdownMap = new Map(); // rate -> {gst, cgst, sgst}
        for (const it of items) {
            const qty = Number(it?.quantity) || 0;
            const rate = Number(it?.rate) || 0;
            const amount = Number(it?.amount) || (qty * rate);
            equipmentTotal += amount;
            const pct = (it?.gst?.rate != null)
                ? Number(it.gst.rate)
                : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0));
            const gstAmt = (amount * pct) / 100;
            const prev = gstBreakdownMap.get(pct) || { gst: 0, cgst: 0, sgst: 0 };
            prev.gst += gstAmt; prev.cgst += gstAmt / 2; prev.sgst += gstAmt / 2;
            gstBreakdownMap.set(pct, prev);
        }
        const subtotal = equipmentTotal;
        let cgst = 0, sgst = 0;
        for (const [, v] of gstBreakdownMap) { cgst += v.cgst; sgst += v.sgst; }
        const totalGst = cgst + sgst;
        const grandTotal = subtotal + totalGst;

        // Quick ROI snapshot values (approx for Page 1)
        const capacityKW = Number(String(quotationData?.system?.capacity || '').replace(/[^0-9.]/g, '')) || 0;
        const monthlyGenKWh = Math.round(capacityKW * 135); // ~4.5 peak sun hours * 30 days
        const tariffPerKWh = Number(quotationData?.tariff?.perKWh) || 8; // ₹/kWh (default)
        const monthlySavingsINR = Math.round(monthlyGenKWh * tariffPerKWh);
        const paybackYears = grandTotal > 0 && monthlySavingsINR > 0 ? (grandTotal / (monthlySavingsINR * 12)) : 0;
        const paybackYearsStr = paybackYears ? paybackYears.toFixed(1) : '-';

        // Create HTML content for PDF
        const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Solar Quotation - ${quotationData.quotationNo}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 6px 8px; background: white; }
                /* Fill the printable width */
                .quotation-container { width: 100%; max-width: none; margin: 0 auto; padding-bottom: 12mm; }
                .top-header { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
                .logo-box { width: 78px; height: 54px; border-radius: 8px; border: 1px solid #e0e0e0; display: flex; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
                .logo-box img { max-width: 100%; max-height: 100%; object-fit: contain; }
                .logo-fallback { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #555; font-size: 14px; }
                .title-banner { flex: 1; text-align: center; padding: 10px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px; }
                .title-banner h1 { margin: 0; font-size: 21px; letter-spacing: 0.5px; }
                .title-banner p { margin: 4px 0 0 0; font-size: 12px; }
                .details-section { display: flex; justify-content: space-between; margin: 8px 0; gap: 10px; }
                .details-box { width: calc(50% - 6px); padding: 8px; border: 1px solid #ddd; border-radius: 8px; }
                .details-box h3 { margin-top: 0; color: #333; border-bottom: 1px solid #ddd; padding-bottom: 3px; font-size: 12px; letter-spacing: 0.2px; }
                .details-box p { margin: 2px 0; line-height: 1.25; font-size: 12px; }
                .details-box p strong { font-size: 13px; }
                .qd-line { font-size: 11px; }
                .qd-line strong { font-size: 11px; }
                .system-specs { background: #f8f9fa; padding: 8px; border-radius: 8px; margin: 8px 0; }
                .system-specs h3 { margin-top: 0; color: #000; font-size: 14px; }
                .gst-line { margin-top: 4px; font-weight: bold; color: #333; }
                .specs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; font-size: 12px; }
                .table { width: 100%; border-collapse: collapse; margin: 10px 0; table-layout: fixed; box-shadow: 0 12px 24px rgba(0,0,0,.05); }
                .table th, .table td { border: 1px solid #e5e9f2; padding: 7px; font-size: 12px; }
                .table th { background: linear-gradient(180deg, #eef2ff, #e7ecff); letter-spacing: .3px; font-weight: 800; text-align: center; color:#29354d; }
                /* Column widths for 6 columns */
                .table colgroup col.col-desc { width: 40%; }
                .table colgroup col.col-hsn { width: 12%; }
                .table colgroup col.col-qty { width: 12%; }
                .table colgroup col.col-rate { width: 12%; }
                .table colgroup col.col-gst { width: 12%; }
                .table colgroup col.col-amt { width: 12%; }
                /* Header/body alignment per column */
                .table th:nth-child(1), .table td:nth-child(1) { text-align: left; }
                .table th:nth-child(2), .table td:nth-child(2) { text-align: center; }
                .table th:nth-child(3), .table td:nth-child(3) { text-align: center; }
                .table th:nth-child(4), .table td:nth-child(4) { text-align: right; }
                .table th:nth-child(5), .table td:nth-child(5) { text-align: right; }
                .table th:nth-child(6), .table td:nth-child(6) { text-align: right; }
                .totals-section { background: #e3f2fd; padding: 10px; border-radius: 8px; margin: 10px 0; }
                .totals-section h3 { margin-top: 0; color: #1976d2; font-size: 16px; }
                .total-row { display: flex; justify-content: space-between; margin: 4px 0; padding: 3px 0; font-size: 13px; }
                .grand-total { border-top: 2px solid #1976d2; font-weight: bold; font-size: 16px; color: #1976d2; }
                .terms-section { background: #fff3cd; padding: 10px; border-radius: 8px; margin: 10px 0; border-left: 4px solid #ffc107; font-size: 12px; }
                .terms-section h3 { margin-top: 0; color: #856404; }
                .terms-section ul { margin: 0; padding-left: 20px; color: #856404; }
                .signatures { display: flex; justify-content: space-between; margin-top: 40px; }
                .signature-box { width: 45%; text-align: center; }
                .signature-line { border-bottom: 1px solid #000; height: 60px; margin-bottom: 10px; }
                .footer { text-align: center; margin-top: 30px; padding: 15px; background: #f8f9fa; border-radius: 8px; color: #666; font-size: 12px; }
                .footer-note { position: fixed; left: 0; right: 0; bottom: 0; text-align: right; font-size: 12px; color: #666; padding: 0 8mm 4mm 8mm; z-index: 9999; }
                /* Multi-page helpers */
                .page-break { display: block; height: 0; page-break-after: always; break-after: page; }
                .page-start { page-break-before: always; break-before: page; }
                @page { size: A4; margin: 8mm; }
                @media print {
                    .page-break { page-break-after: always !important; break-after: page !important; }
                    .page-start { page-break-before: always !important; break-before: page !important; }
                }
                /* Purple banner header full width with logo behind (solid color) */
                .header { position: relative; overflow: hidden; display: flex; justify-content: space-between; align-items: center; padding: 12px 14px 12px 14px; padding-right: 220px; border-radius: 12px; margin-bottom: 32px; box-shadow: 0 14px 28px rgba(118,75,162,0.25), 0 8px 18px rgba(118,75,162,0.22); background: #764BA2; color:#fff; border: 1px solid rgba(255,255,255,0.22); }
                .header::after { content: ""; position: absolute; right: 8px; top: -22px; width: 260px; height: 260px; background-image: url('${logoUrl}'); background-size: contain; background-repeat: no-repeat; background-position: right center; opacity: 0.35; filter: grayscale(4%); pointer-events: none; z-index: 0; }
                .header-left { position: relative; z-index: 1; display: flex; flex-direction: column; max-width: 44%; color: #fff; }
                .capacity { font-size: 24px; font-weight: 800; letter-spacing: 0.6px; text-shadow: 0 2px 6px rgba(0,0,0,0.18); }
                .divider { width: 80px; height: 3px; background: rgba(255,255,255,0.9); margin: 8px 0 10px; border-radius: 2px; }
                .proposal-title { font-size: 18px; font-weight: 700; margin: 0; letter-spacing: .3px; }
                .proposal-sub { font-size: 12px; opacity: 0.9; margin-top: 2px; }
                .header-right { position: relative; z-index: 1; text-align: right; max-width: 32%; padding-right: 8px; color: #fff; }
                .for-label { font-size: 11px; opacity: 0.8; margin-bottom: 2px; }
                .customer-name { font-size: 16px; font-weight: 800; text-shadow: none; }
                .customer-loc { font-size: 11px; opacity: 0.85; margin-top: 2px; }
                .valid-till { font-size: 11px; margin-top: 6px; opacity: 0.9; }
                @media (max-width: 640px) {
                  .header::before { width: 100%; }
                  .header-right { color: #fff; }
                }
                /* Project Site Summary styles */
                .project-summary { display: grid; grid-template-columns: 1fr 2fr; align-items: start; gap: 30px; margin: 44px 4px 26px; }
                .ps-left { display: flex; align-items: center; }
                .ps-bar { width: 6px; height: 28px; background: #764BA2; border-radius: 3px; margin-right: 12px; }
                .ps-title { font-size: 22px; color: #764BA2; font-weight: 600; }
                .ps-right { background: #f9fbff; padding: 18px 18px; border-radius: 10px; border: 1px solid #e7eef8; box-shadow: none; }
                .ps-table { width: 100%; border-collapse: collapse; }
                .ps-table td { padding: 8px 6px; border-bottom: 1px solid rgba(0,0,0,0.15); }
                .ps-table tr:last-child td { border-bottom: none; }
                .ps-label { color: #46607a; }
                .ps-value { font-weight: 700; color: #111; text-align: right; }
                /* Company intro panel on Page 1 */
                .intro { display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px; align-items: stretch; margin: 28px 4px 24px; }
                .intro-text, .intro-img { height: 100%; }
                .intro-img { width: 100%; min-height: 130px; border-radius: 10px; background: #ffffff; display:flex; flex-direction:column; align-items:flex-start; justify-content:space-between; color:#334; font-weight:500; border: 1px solid #e7eef8; padding: 12px 14px; box-shadow: 0 8px 18px rgba(0,0,0,.05); }
                .intro-title-row { display:flex; align-items:center; gap:10px; margin-bottom: 6px; }
                .intro-logo { height: 30px; width:auto; object-fit: contain; opacity:.95; }
                .intro-heading { font-weight:700; color:#2b3850; }
                .intro-mini { font-size: 12px; line-height: 1.45; color:#556; margin-top: 4px; }
                .intro-text { background: #ffffff; border: 1px solid #e7eef8; border-radius: 14px; padding: 16px 18px; line-height: 1.6; font-size: 13px; color: #34495e; box-shadow: 0 10px 22px rgba(0,0,0,.06); }
                .company-summary-title { display:flex; align-items:center; gap:10px; font-weight:800; color:#2b3850; margin:0 0 6px; }
                .company-summary-title .bar { width:6px; height:20px; background:#764BA2; border-radius:3px; }
                /* Generic spacing helper */
                .block-gap { margin: 16px 0; }
                .intro-title { font-weight: 700; margin-bottom: 6px; color: #764BA2; }
                /* ROI snapshot cards */
                .pill-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 70px 2px 22px; }
                .pill-card { position: relative; background: linear-gradient(180deg, rgba(255,255,255,0.85), rgba(248,251,255,0.95)); border: 1px solid rgba(231,238,248,0.9); border-radius: 999px; padding: 12px 36px; box-shadow: 0 10px 20px rgba(102,126,234,0.12); backdrop-filter: blur(4px); }
                .pill-card::before { content:""; position:absolute; inset:0; border-radius: 999px; background: radial-gradient(120% 120% at 0% 0%, rgba(255,255,255,0.5), rgba(255,255,255,0)); opacity:.5; }
                .pill-label { font-size: 12px; color: #2b3850; letter-spacing: .2px; white-space: nowrap; }
                .pill-value { font-size: 18px; font-weight: 800; color: #2b3850; margin-top: 4px; }
                .badge-chip { display:inline-block; padding: 6px 10px; border-radius:999px; background: linear-gradient(180deg, rgba(255,255,255,0.9), #eef4ff); border:1px solid #dde7ff; box-shadow: 0 6px 12px rgba(0,0,0,.06); font-size:12px; font-weight:700; color:#2a3b5a; }
                /* Trust/benefits list */
                .benefits { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 18px; margin: 12px 2px 6px; }
                .benefit { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: #34495e; }
                .tick { color: #764BA2; font-weight: 900; }
                /* CTA banner */
                /* Premium CTA pill - solid purple */
                .cta { position: relative; background: #764BA2; color:#fff; padding: 14px 18px; border-radius: 14px; margin: 26px 6px 8px; font-weight: 700; text-align: center; border: 1px solid rgba(255,255,255,0.35); box-shadow: 0 10px 22px rgba(118,75,162,0.25), inset 0 1px 0 rgba(255,255,255,0.4); letter-spacing: .2px; }
                .cta::before { content: "⚡"; position: absolute; left: 14px; top: 50%; transform: translateY(-50%); font-size: 16px; filter: drop-shadow(0 1px 1px rgba(0,0,0,.2)); }
                .cta .highlight { background: rgba(255,255,255,0.18); padding: 2px 8px; border-radius: 999px; margin: 0 6px; border: 1px solid rgba(255,255,255,0.35); display: inline-block; }
                /* Page 3 visuals */
                .section-title { display: flex; align-items: center; gap: 10px; color: #764BA2; font-weight: 700; margin: 10px 2px 14px; }
                .section-title .bar { width: 6px; height: 22px; background: #764BA2; border-radius: 3px; }
                .page3-card { background: #ffffff; border: 1px solid #e7eef8; border-radius: 12px; padding: 18px 18px 14px; }
                /* Page 1 Financial Summary cards */
                .stats-cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin: 12px 2px 10px; }
                .stats-card { background: #ffffff; border: 1px solid #e7eef8; border-radius: 12px; padding: 14px 16px; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }
                .stats-label { font-size: 11px; color: #5b738b; letter-spacing: .2px; }
                .stats-value { font-size: 18px; font-weight: 800; color: #764BA2; margin-top: 4px; }
                /* Page 1 Project Essentials */
                .essentials { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; margin: 38px 2px 26px; }
                .ess-card { background: #f7f9ff; border: 1px solid #e1e9ff; border-radius: 10px; padding: 12px 14px; }
                .ess-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; font-size: 12px; }
                .ess-label { color: #46607a; }
                .ess-value { font-weight: 700; color: #111; text-align: right; }
                /* Page 2 visuals */
                .card { background: linear-gradient(180deg, rgba(255,255,255,.96), #f8fbff); border:1px solid #e7eef8; border-radius:14px; padding:14px 16px; box-shadow: 0 10px 20px rgba(0,0,0,.05); }
                .section-head { display:flex; align-items:center; gap:10px; margin:0 0 10px; }
                .section-head .bar { width:6px; height:20px; background:#764BA2; border-radius:3px; }
                .section-head .title { font-weight:800; color:#2b3850; letter-spacing:.2px; }
                .details-grid { display:grid; grid-template-columns: repeat(3, 1fr); gap: 12px; align-items:center; }
                .box { border:1px solid #e7eef8; border-radius:10px; padding:10px 12px; background:#fff; }
                .label { font-size:11px; color:#6a7b8f; }
                .value { font-weight:700; color:#1f2d3d; }
                .chips { display:flex; flex-wrap:wrap; gap:8px; }
                .chip { background:#ffffff; color:#1f2d3d; border:1px solid #e7eef8; padding:6px 10px; border-radius:999px; font-size:12px; }
                /* Specs highlight */
                .specs-card { background: linear-gradient(180deg, rgba(255,255,255,.96), #f8fbff); border:1px solid #e7eef8; border-radius:14px; padding:14px 16px; box-shadow: 0 10px 20px rgba(0,0,0,.05); }
                .specs-title { display:flex; align-items:center; gap:10px; font-weight:800; color:#2b3850; margin:0 0 10px; }
                .specs-title .bar { width:6px; height:20px; background:#764BA2; border-radius:3px; }
                .specs-grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:10px 14px; }
                .spec-item { background:#ffffff; border:1px solid #e7eef8; border-radius:10px; padding:10px 12px; }
                .spec-item .label { font-size:11px; color:#6a7b8f; margin-bottom:2px; }
                .spec-item .val { font-weight:800; color:#1f2d3d; }
                /* Quotation details highlight */
                .qd-card { background: linear-gradient(180deg, rgba(255,255,255,0.95), #f7faff); border:1px solid #e7eef8; border-radius:14px; padding:12px 14px; box-shadow: 0 10px 20px rgba(0,0,0,.06); }
                .qd-title { display:flex; align-items:center; gap:10px; margin:0 0 8px; font-weight:800; color:#2b3850; }
                .qd-title .bar { width:6px; height:18px; background:#764BA2; border-radius:3px; }
                .qd-grid { display:grid; grid-template-columns: repeat(3, 1fr); gap: 10px 14px; }
                .qd-item { border:1px solid #e7eef8; border-radius:12px; padding:10px 12px; background:#fff; box-shadow: 0 6px 14px rgba(0,0,0,.05); }
                .qd-item .label { font-size:11px; color:#6a7b8f; margin-bottom:2px; }
                .qd-item .val { font-weight:800; color:#1f2d3d; }
                /* TO Customer box */
                .details-section { display:block; margin-left: 0; margin-right: 0; width: 100%; }
                .details-row { display:grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
                .details-row > * { width: 100%; margin-bottom: 0; }
                .details-box { background:#ffffff; border:1px solid #e7eef8; border-radius:12px; padding:12px 14px; width: 100%; box-sizing: border-box; max-width: none; }
                .details-title { display:flex; align-items:center; gap:10px; font-weight:800; color:#2b3850; margin:0 0 8px; }
                .details-title .bar { width:6px; height:18px; background:#764BA2; border-radius:3px; }
                .kv-grid { display:grid; grid-template-columns: 90px 1fr; gap:6px 12px; font-size:12px; }
                .kv-grid .k { color:#6a7b8f; }
                .kv-grid .v { font-weight:700; color:#1f2d3d; }
                /* Table polish */
                .table thead tr { background:#f8f9fb; }
                .table tbody tr:nth-child(even) { background:#fafbff; }
                .table td.amount { font-weight:600; color:#2a4a68; }
                /* Totals strip */
                .totals-section { background: linear-gradient(180deg, rgba(255,255,255,.96), #f3f8ff); border:1px solid #e7eef8; box-shadow: 0 10px 20px rgba(0,0,0,.05); border-radius: 12px; padding: 10px 12px; }
                .totals-section h3 { color:#764BA2; margin-top:0; }
                .totals-section .total-row { display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #eef2f7; }
                .totals-section .total-row:last-child { border-bottom:none; }
                .totals-section .grand-total { border-top:2px solid #764BA2; color:#764BA2; font-weight:800; padding-top:8px; }
                .grand-highlight { background: #ffffff; color:#1f2d3d; padding:8px 12px; border-radius:8px; display:flex; justify-content:space-between; margin-top:8px; font-weight:800; border:2px solid #764BA2; }
                .gen-grid { width: 100%; margin: 12px 0 24px; row-gap: 12px; }
                .gen-row { display: grid; grid-template-columns: 42px 1fr 80px; align-items: center; gap: 14px; margin: 10px 0; }
                /* Extra breathing room just below month labels (affects Jan, Feb, ... all months) */
                .gen-row > div:first-child { padding-bottom: 2px; }
                .gen-bar-bg { background: #F0EEF7; height: 14px; border-radius: 10px; position: relative; overflow: hidden; }
                .gen-bar-fill { background: linear-gradient(90deg, #E0D6F5 0%, #C0A9EA 100%); height: 100%; border-radius: 10px; }
                .gen-value { font-size: 11px; color: #2a4a68; text-align: right; font-weight: 600; }
                .impact-row { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 14px; }
                .impact-card { background: #764BA2; color: #fff; padding: 16px; border-radius: 12px; text-align: center; border: 1px solid rgba(0,0,0,0.04); box-shadow: 0 6px 14px rgba(118,75,162,0.25); }
                /* New layout for Environmental Impact */
                .impact-layout { display: grid; grid-template-columns: 1.05fr 1.2fr; gap: 10px; align-items: stretch; margin-top: 12px; }
                .impact-text { font-size: 12px; color: #35495e; background:#ffffff; border:1px solid #e7eef8; border-radius:12px; padding:8px 10px; }
                .impact-text h4 { margin:0 0 6px; color:#764BA2; }
                .impact-text ul { margin:6px 0 0 18px; padding:0; }
                .impact-cards { display:grid; grid-template-columns: 1fr 1fr; gap:12px; }
                .impact-note { font-size: 10px; color: #7a8b9b; margin-top: 8px; }
                .impact-title { font-size: 12px; opacity: 0.95; margin-top: 8px; }
                .impact-value { font-size: 18px; font-weight: 800; margin-top: 6px; }
                /* Lists styling for Payment Terms & T&C */
                .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
                .info-box { background: #ffffff; border: 1px solid #e7eef8; border-radius: 12px; padding: 14px 16px; }
                .num-list { margin: 6px 0 0 0; padding-left: 0; list-style: none; font-size: 12px; color: #000; }
                .num-list li { position: relative; margin: 6px 0 6px 18px; line-height: 1.4; }
                .num-list li::before { content: "\\2713"; /* checkmark */ position: absolute; left: -18px; top: 0; color: #6a11cb; background: #eef2ff; width: 14px; height: 14px; border-radius: 50%; display: grid; place-items: center; font-size:10px; box-shadow: 0 2px 4px rgba(106,17,203,0.15); }
                /* Page 3 wrapper to avoid footer overlap and add side padding */
                .page3 { padding: 2px 2px 10mm; width: 100%; }
                
                /* Page 1: Company Info block */
                .company-info { background:#f3f7ff; border:1px solid #e0e9ff; border-radius:10px; padding:12px 14px; margin:10px 2px 8mm; page-break-inside: avoid; break-inside: avoid; }
                .ci-title { display:flex; align-items:center; gap:10px; margin-bottom:8px; font-weight:800; color:#2b3850; }
                .ci-title .bar { width:6px; height:20px; background:#667EEA; border-radius:3px; }
                .ci-grid { display:grid; grid-template-columns: 1.2fr 1fr 1fr; gap:12px; font-size:12px; }
                .ci-col h4 { margin:4px 0 6px; color:#334e68; }
                .ci-item { margin:4px 0; color:#34495e; }
                .contact-chips { display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; }
                .chip-inline { background:#eef2ff; border:1px solid #dbe2ff; color:#1f2d3d; padding:6px 10px; border-radius:999px; font-size:12px; }
                .spacer-6mm { height: 6mm; }
                .push-bottom { margin-top: 12px; }
            </style>
        </head>
        <body>
            <div class="quotation-container">
                <!-- Page 1: Blue header + Project Site Summary -->
                <div class="header">
                    <div class="header-left">
                        <div class="capacity">${quotationData.system?.capacity || ''}</div>
                        <div class="divider"></div>
                        <div class="proposal-title">On-Grid Solar Proposal</div>
                        <div class="proposal-sub">Residential</div>
                    </div>

                    <div class="header-right">
                        <div class="for-label">For</div>
                        <div class="customer-name">${quotationData.customer?.name || ''}</div>
                        ${(quotationData.customer?.city || quotationData.customer?.state) ? `<div class="customer-loc">${[quotationData.customer?.city, quotationData.customer?.state].filter(Boolean).join(', ')}</div>` : ''}
                        <div class="valid-till">Valid till: ${quotationData.validTill ? new Date(quotationData.validTill).toLocaleDateString('en-IN') : ''}</div>
                    </div>
                </div>

                <!-- Company intro (Company summary on left, Project Site on right) -->
                <div class="intro">
                    <div class="intro-text">
                        <div class="company-summary-title"><div class="bar"></div>Company Info</div>
                        <div class="intro-title">${quotationData.company?.name || 'Our Company'}</div>
                        <div style="margin:4px 0 8px; font-size:12px; color:#556;">
                            <strong>GSTIN:</strong> ${quotationData.company?.gst || '-'}
                        </div>
                        <div style="font-size:12px; color:#556;">${quotationData.company?.address || ''}</div>
                        <div class="contact-chips" style="margin-top:8px;">
                            ${quotationData.company?.phone ? `<span class=\"chip-inline\">${quotationData.company.phone}</span>` : ''}
                            ${quotationData.company?.email ? `<span class=\"chip-inline\">${quotationData.company.email}</span>` : ''}
                        </div>
                    </div>
                    <div class="intro-img">
                        <div class="intro-title-row">
                            ${logoUrl ? `<img class=\"intro-logo\" src=\"${logoUrl}\" alt=\"Logo\" />` : ''}
                            <div class="intro-heading">About Company</div>
                        </div>
                        <div class="intro-mini">${quotationData.company?.about ? quotationData.company.about : 'We deliver efficient and reliable solar solutions with complete EPC services — design, supply, installation and after-sales support.'}</div>
                    </div>
                </div>

             

                <!-- ROI Snapshot (below project summary) -->
                <div class="pill-cards">
                    <div class="pill-card">
                        <div class="pill-label">Estimated Monthly Generation</div>
                        <div class="pill-value">${monthlyGenKWh} kWh</div>
                    </div>
                    <div class="pill-card">
                        <div class="pill-label">Estimated Monthly Savings</div>
                        <div class="pill-value">₹${monthlySavingsINR.toLocaleString()}</div>
                    </div>
                    <div class="pill-card">
                        <div class="pill-label">Indicative Payback Period</div>
                        <div class="pill-value">${paybackYearsStr} Years</div>
                    </div>
                </div>



                   <div class="project-summary">
                    <div class="ps-left">
                        <div class="ps-bar"></div>
                        <div class="ps-title">Project Site Summary</div>
                    </div>
                    <div class="ps-right">
                        <table class="ps-table">
                            <tr><td class="ps-label">Project Capacity</td><td class="ps-value">${quotationData.system?.capacity || '-'}</td></tr>
                            <tr><td class="ps-label">Project Type</td><td class="ps-value">${quotationData.system?.projectType || 'On-Grid, Rooftop'}</td></tr>
                            <tr><td class="ps-label">Project Class</td><td class="ps-value">${quotationData.system?.projectClass || 'Residential'}</td></tr>
                            <tr><td class="ps-label">DISCOM</td><td class="ps-value">${quotationData.system?.discom || '-'}</td></tr>
                        </table>
                    </div>
                </div>

                <!-- Financial Summary (Page 1 highlights) -->
               
                

                <!-- Project Essentials -->
                <div class="essentials">
                    <div class="ess-card">
                        <div class="ess-grid">
                            <div class="ess-label">Location</div><div class="ess-value">${quotationData.customer?.city || quotationData.customer?.address?.split(',')?.pop() || '-'}</div>
                            <div class="ess-label">Roof Type</div><div class="ess-value">${quotationData.system?.roofType || 'RCC / Metal'}</div>
                            <div class="ess-label">Structure</div><div class="ess-value">${quotationData.system?.structure || 'Fixed Tilt'}</div>
                            <div class="ess-label">Proposed Tilt</div><div class="ess-value">${quotationData.system?.tilt || '20–25°'}</div>
                        </div>
                    </div>
                    <div class="ess-card">
                        <div class="ess-grid">
                            <div class="ess-label">Panel Warranty</div><div class="ess-value">${quotationData.warranty?.panel || '25 Years'}</div>
                            <div class="ess-label">Inverter Warranty</div><div class="ess-value">${quotationData.warranty?.inverter || '5 Years'}</div>
                            <div class="ess-label">Install Timeline</div><div class="ess-value">${quotationData.timeline?.installation || '3–5 Days'}</div>
                            <div class="ess-label">Net Metering</div><div class="ess-value">${quotationData.timeline?.netMetering || '15–20 Days'}</div>
                        </div>
                    </div>
                </div>

                
                <!-- CTA at the end of Page 1 -->
                <div class="cta">Ready to go solar? <span class="highlight">Approve now</span> to lock today’s pricing and start saving from Day 1.</div>

                <!-- Force Page 2 start -->
                <div class="page-break"></div>

                <!-- Page 2: Quotation details + specs -->
                <div class="page-start block-gap qd-card">
                    <div class="qd-title"><div class="bar"></div>Quotation Details</div>
                    <div class="qd-grid">
                        <div class="qd-item"><div class="label">Quotation No</div><div class="val">${quotationData.quotationNo}</div></div>
                        <div class="qd-item"><div class="label">Date</div><div class="val">${quotationData.date ? new Date(quotationData.date).toLocaleDateString('en-IN') : 'N/A'}</div></div>
                        <div class="qd-item"><div class="label">System Capacity</div><div class="val">${quotationData.system?.capacity || 'N/A'}</div></div>
                    </div>
                </div>

                <!-- Customer + Bank Info (Page 2) -->
                <div class="details-section block-gap">
                    <div class="details-row">
                        <div class="details-box">
                            <div class="details-title"><div class="bar"></div>TO</div>
                            <div class="kv-grid">
                                <div class="k">Name</div><div class="v">${quotationData.customer?.name || 'N/A'}</div>
                                <div class="k">Address</div><div class="v">${quotationData.customer?.address || 'N/A'}</div>
                                <div class="k">Phone</div><div class="v">${quotationData.customer?.phone || 'N/A'}</div>
                                <div class="k">Email</div><div class="v">${quotationData.customer?.email || 'N/A'}</div>
                            </div>
                        </div>
                        <div class="details-box">
                            <div class="details-title"><div class="bar"></div>Bank Details</div>
                            <div class="kv-grid">
                                <div class="k">Bank</div><div class="v">${quotationData.company?.bank?.name || '-'}</div>
                                <div class="k">Account Name</div><div class="v">${quotationData.company?.bank?.accountName || '-'}</div>
                                <div class="k">Account No.</div><div class="v">${quotationData.company?.bank?.accountNumber || '-'}</div>
                                <div class="k">IFSC</div><div class="v">${quotationData.company?.bank?.ifsc || '-'}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- System Specifications (highlighted) -->
                <div class="system-specs block-gap specs-card">
                    <div class="specs-title"><div class="bar"></div>System Specifications</div>
                    <div class="specs-grid">
                        <div class="spec-item">
                            <div class="label">Panel Type</div>
                            <div class="val">${quotationData.system?.panelType || 'N/A'}</div>
                        </div>
                        <div class="spec-item">
                            <div class="label">Panel Wattage</div>
                            <div class="val">${quotationData.system?.panelWattage || 'N/A'}</div>
                        </div>
                        <div class="spec-item">
                            <div class="label">Number of Panels</div>
                            <div class="val">${quotationData.system?.numberOfPanels || 'N/A'}</div>
                        </div>
                        <div class="spec-item">
                            <div class="label">Inverter</div>
                            <div class="val">${quotationData.system?.inverterType || 'N/A'}</div>
                        </div>
                        <div class="spec-item">
                            <div class="label">Roof Area</div>
                            <div class="val">${quotationData.system?.roofArea || 'N/A'}</div>
                        </div>
                        <div class="spec-item">
                            <div class="label">Est. Generation</div>
                            <div class="val">${quotationData.system?.estimatedGeneration || 'N/A'}</div>
                        </div>
                    </div>
                </div>

                <!-- Equipment Table -->
                <div class="block-gap">
                    <h3>Equipment & Materials</h3>
                    <table class="table">
                        <colgroup>
                            <col class="col-desc" />
                            <col class="col-hsn" />
                            <col class="col-qty" />
                            <col class="col-rate" />
                            <col class="col-gst" />
                            <col class="col-amt" />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>Item Description</th>
                                <th>HSN/SAC</th>
                                <th>Qty (Unit)</th>
                                <th>Rate (₹)</th>
                                <th>GST</th>
                                <th>Amount (₹)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${quotationData.equipment && quotationData.equipment.length > 0 ? quotationData.equipment.map(item => `
                                <tr>
                                    <td>${item.item || 'N/A'}</td>
                                    <td>${item.hsn || ''}</td>
                                    <td style="text-align: center;">${(item.quantity || 0)} ${(item.unit || 'pcs')}</td>
                                    <td class="amount">₹${(item.rate || 0).toLocaleString()}</td>
                                    <td class="amount">₹${(((item.amount || ((item.quantity || 0) * (item.rate || 0))) * ((item?.gst?.rate != null ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0))))) / 100).toLocaleString()} (${(item?.gst?.rate != null ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0)))}%)</td>
                                    <td class="amount">₹${(() => { const baseAmt = (item.amount || ((item.quantity || 0) * (item.rate || 0))); const pct = (item?.gst?.rate != null ? Number(item.gst.rate) : (Number(quotationData?.gstRates?.cgst || 0) + Number(quotationData?.gstRates?.sgst || 0))); const gstAmt = (baseAmt * pct) / 100; return (baseAmt + gstAmt).toLocaleString(); })()}</td>
                                </tr>
                            `).join('') : '<tr><td colspan="6" style="text-align: center;">No equipment items</td></tr>'}
                        </tbody>
                        <tfoot>
                            <tr style="background: #f8f9fa;">
                                <td colspan="5" style="text-align: left;"><strong>Equipment Subtotal</strong></td>
                                <td style="text-align: right;"><strong>₹${equipmentTotal.toLocaleString()}</strong></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <!-- Services Table removed intentionally (as requested) -->

                <!-- Totals Section -->
                <div class="totals-section block-gap" style="border-radius:10px;">
                    <h3>Pricing Summary</h3>
                    <div class="total-row">
                        <span>Sub Total:</span>
                        <span>₹${subtotal.toLocaleString()}</span>
                    </div>
                    ${Array.from(gstBreakdownMap.entries()).sort((a, b) => a[0] - b[0]).map(([rate, vals]) => `
                        <div class=\"total-row\">
                            <span>CGST@${rate / 2}%:</span>
                            <span>₹${Math.round(vals.cgst).toLocaleString()}</span>
                        </div>
                        <div class=\"total-row\">
                            <span>SGST@${rate / 2}%:</span>
                            <span>₹${Math.round(vals.sgst).toLocaleString()}</span>
                        </div>
                    `).join('')}
                    <div class="total-row">
                        <span>Total GST:</span>
                        <span>₹${Math.round(totalGst).toLocaleString()}</span>
                    </div>
                    <div class="total-row grand-total">
                        <span>GRAND TOTAL:</span>
                        <span>₹${Math.round(subtotal).toLocaleString()}</span>
                    </div>
                </div>

                <!-- Force Page 3 start -->
                <div class="page-break"></div>

                <!-- Page 3: Payment & Terms first, then Generation & Impact -->
                <div class="page-start">
                    <!-- Payment Terms -->
                    <div class="section-title"><div class="bar"></div>Payment Terms</div>
                    <ol class="num-list">
                        ${(() => {
                const payment = quotationData.paymentTerms || [
                    'Advance at booking - 10%',
                    'At the time of material dispatch - 80%',
                    'After grid connection - 10%'
                ];
                return payment.map(p => `<li>${p}</li>`).join('')
            })()}
                    </ol>

                    <!-- Terms & Conditions -->
                    <div class="section-title" style="margin-top: 16px;"><div class="bar"></div>Terms & Conditions</div>
                    <ol class="num-list">
                        ${(() => {
                const defaults = [
                    'Prices quoted are valid till proposal validity.',
                    'Offer price may vary after detailed site survey or with change in site conditions.',
                    'Customer shall provide supply for electricity, water connection during installation & commissioning.',
                    'Customer shall provide suitable and safe space to keep the material during installation & commissioning.',
                    'Customer shall provide other facilities like ladder/stool/high-stool etc. wherever required.',
                    'Customer shall provide working internet connection (wifi/lan) and auxiliary power supply for data logger.',
                    'Customer shall provide free access for service personal to work at the roof and the meter board or wherever required for performing the service.',
                    'Complete work may take 1.5 to 2 months from the date of order confirmation. Installation of meter may take 15 to 20 days after installation of plant depends on DISCOM.',
                    'Any customization during installation must inform to company representative in written.'
                ];
                const terms = Array.isArray(quotationData.terms) && quotationData.terms.length ? quotationData.terms : defaults;
                return terms.map(t => `<li>${t}</li>`).join('')
            })()}
                    </ol>

                    <!-- Annual Generation -->
                    <div class="section-title" style="margin-top:18px;"><div class="bar"></div>Annual Generation</div>
                    <div class="gen-grid">
                        ${(() => {
                const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                const monthly = (quotationData.generation && quotationData.generation.monthly) || []
                const fallback = [322, 342, 454, 446, 433, 392, 319, 372, 357, 392, 334, 356]
                const data = months.map((m, i) => ({ m, v: Number(monthly[i] ?? fallback[i]) }))
                const max = Math.max(...data.map(d => d.v), 1)
                return data.map(d => `
                                <div class="gen-row">
                                    <div>${d.m}</div>
                                    <div class="gen-bar-bg"><div class="gen-bar-fill" style="width:${(d.v / max * 100).toFixed(0)}%"></div></div>
                                    <div class="gen-value">${d.v} kWh</div>
                                </div>
                            `).join('')
            })()}
                    </div>

                    <!-- Environmental Impact -->
                    <div class="section-title" style="margin-top:18px;"><div class="bar"></div>Environmental Impact</div>
                    <div class="impact-layout">
                        <div class="impact-text">
                            <h4>What this means</h4>
                            <ul>
                                <li>Lower carbon footprint with clean solar energy.</li>
                                <li>Equivalent plantation impact shown for easy understanding.</li>
                                <li>Figures are indicative and may vary by site conditions.</li>
                            </ul>
                            <div class="impact-note">All estimates are indicative and based on average irradiation for your region.</div>
                        </div>
                        <div class="impact-cards">
                            <div class="impact-card">
                                <div style="font-size:28px;">☁️</div>
                                <div class="impact-title">Carbon Dioxide Offset</div>
                                <div class="impact-value">${(quotationData.impact?.co2Tons ?? 84)} Tons</div>
                            </div>
                            <div class="impact-card">
                                <div style="font-size:28px;">🌳</div>
                                <div class="impact-title">Equivalent Trees Planted</div>
                                <div class="impact-value">${(quotationData.impact?.trees ?? 135)} Trees</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Queries Footer Note (fixed at page bottom) -->
                <div class="footer-note">
                    If any queries, please contact: <strong>${quotationData.company?.phone || '+91'}</strong> | <strong>${quotationData.company?.email || 'N/A'}</strong>
                </div>

                
            </div>
        </body>
        </html>
        `;

        let browser;
        try {
            console.log('🚀 Starting PDF generation...');

            browser = await puppeteer.launch({
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--single-process',
                    '--disable-gpu'
                ]
            });

            console.log('✅ Browser launched successfully');

            const page = await browser.newPage();

            // Set viewport for better rendering
            await page.setViewport({ width: 1200, height: 800 });

            console.log('📄 Setting HTML content...');
            await page.setContent(htmlContent, {
                waitUntil: ['networkidle0', 'domcontentloaded'],
                timeout: 60000
            });
            // Ensure print CSS and page breaks are honored
            try { await page.emulateMediaType('print') } catch { }

            // Prepare footer template with page numbers
            const contactPhone = (quotationData.company?.phone || '+91');
            const contactEmail = (quotationData.company?.email || '');
            const footerTemplate = `
                <div style="width:100%; font-size:10px; color:#666; padding:0 10mm; display:flex; align-items:center; justify-content:space-between;">
                    <div style="opacity:.9;">${quotationData.company?.name || ''}</div>
                    <div style="opacity:.9;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>
                    <div style="opacity:.9;">${contactPhone}${contactEmail ? ' | ' + contactEmail : ''}</div>
                </div>`;

            console.log('🖨️ Generating PDF...');
            const pdfBuffer = await page.pdf({
                format: 'A4',
                printBackground: true,
                preferCSSPageSize: true,
                displayHeaderFooter: true,
                headerTemplate: '<div></div>',
                footerTemplate,
                margin: {
                    top: '8mm',
                    right: '8mm',
                    bottom: '12mm',
                    left: '8mm'
                }
            });

            console.log('📊 PDF buffer generated, size:', pdfBuffer.length, 'bytes');

            // Validate PDF buffer
            if (!pdfBuffer || pdfBuffer.length === 0) {
                throw new Error('PDF generation failed - empty buffer');
            }

            // More robust PDF validation using raw byte comparison
            const b0 = pdfBuffer[0], b1 = pdfBuffer[1], b2 = pdfBuffer[2], b3 = pdfBuffer[3];
            const headerIsPDF = b0 === 0x25 && b1 === 0x50 && b2 === 0x44 && b3 === 0x46; // '%PDF'
            console.log('🔍 PDF header bytes:', b0, b1, b2, b3, '=> headerIsPDF:', headerIsPDF);
            if (!headerIsPDF) {
                // Log first 64 bytes (as hex) for debugging but do not block download if buffer exists
                const firstBytesHex = Array.from(pdfBuffer.slice(0, 64)).map(x => x.toString(16).padStart(2, '0')).join(' ');
                console.warn('⚠️ Unexpected PDF header. First bytes (hex):', firstBytesHex);
                // Continue anyway since many PDF generators still work without strict header match
            }

            console.log('✅ PDF generated successfully for download, size:', pdfBuffer.length, 'bytes');

            // Set response headers for PDF download (robust)
            res.status(200);
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="Solar_Quotation_${quotationData.quotationNo}.pdf"`);
            res.setHeader('Content-Length', Buffer.byteLength(pdfBuffer));
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            res.setHeader('Accept-Ranges', 'none');

            // Write and end explicitly to avoid chunking/compression quirks
            res.end(pdfBuffer);

        } finally {
            if (browser) {
                console.log('🔒 Closing browser...');
                await browser.close();
            }
        }

    } catch (error) {
        console.error('PDF generation error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate PDF',
            error: error.message
        });
    }
});
export default router;