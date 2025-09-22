import express from 'express';
import { extractPDFData, extractScanData, uploadMiddleware } from '../controllers/documents.js';

const router = express.Router();

// Route for PDF data extraction
router.post('/extract', uploadMiddleware, extractPDFData);

// Route for scanned document data extraction
router.post('/scan-extract', uploadMiddleware, extractScanData);

export default router;
