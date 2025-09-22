import express from 'express';
import QuotationHistory from '../models/QuotationHistoryModel.js';

const router = express.Router();

// Get all quotation history
router.get('/all', async (req, res) => {
    try {
        const quotations = await QuotationHistory.find().sort({ date: -1 });
        res.status(200).json({
            success: true,
            data: quotations
        });
    } catch (error) {
        console.error('Error fetching quotation history:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quotation history',
            error: error.message
        });
    }
});

// Save new quotation to history
router.post('/save', async (req, res) => {
    try {
        const {
            quotationNo,
            customerName,
            customerEmail,
            customerPhone,
            customerAddress,
            date,
            amount,
            systemCapacity,
            quotationData,
            equipmentTotal,
            servicesTotal,
            subtotal,
            cgst,
            sgst,
            totalGst,
            grandTotal,
            sentVia
        } = req.body;

        const newQuotation = new QuotationHistory({
            quotationNo,
            customerName,
            customerEmail,
            customerPhone,
            customerAddress,
            date: date || new Date(),
            amount: grandTotal || amount,
            systemCapacity,
            status: 'sent',
            sentVia: sentVia || 'email',
            quotationData,
            equipmentTotal,
            servicesTotal,
            subtotal,
            cgst,
            sgst,
            totalGst,
            grandTotal
        });

        const savedQuotation = await newQuotation.save();
        
        res.status(201).json({
            success: true,
            message: 'Quotation saved to history',
            data: savedQuotation
        });
    } catch (error) {
        console.error('Error saving quotation to history:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save quotation to history',
            error: error.message
        });
    }
});

// Get quotation by ID
router.get('/:id', async (req, res) => {
    try {
        const quotation = await QuotationHistory.findById(req.params.id);
        
        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        res.status(200).json({
            success: true,
            data: quotation
        });
    } catch (error) {
        console.error('Error fetching quotation:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch quotation',
            error: error.message
        });
    }
});

// Download PDF for specific quotation
router.post('/download-pdf', async (req, res) => {
    try {
        const { quotationId } = req.body;
        
        const quotation = await QuotationHistory.findById(quotationId);
        
        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        // Generate PDF using the same function from email route
        const { generateQuotationPDF } = await import('./email.js');
        
        const pdfBuffer = await generateQuotationPDF({
            quotationData: quotation.quotationData,
            equipmentTotal: quotation.equipmentTotal,
            servicesTotal: quotation.servicesTotal,
            subtotal: quotation.subtotal,
            cgst: quotation.cgst,
            sgst: quotation.sgst,
            totalGst: quotation.totalGst,
            grandTotal: quotation.grandTotal
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${quotation.quotationNo}.pdf"`);
        res.send(pdfBuffer);

    } catch (error) {
        console.error('Error downloading PDF:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to download PDF',
            error: error.message
        });
    }
});

// Update quotation status
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        
        const quotation = await QuotationHistory.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Quotation status updated',
            data: quotation
        });
    } catch (error) {
        console.error('Error updating quotation status:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update quotation status',
            error: error.message
        });
    }
});

export default router;
