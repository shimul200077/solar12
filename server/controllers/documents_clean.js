import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pdf from 'pdf-parse/lib/pdf-parse.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Extract data from PDF - FULLY DYNAMIC
export const extractPDFData = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    
    // Read and parse PDF
    const dataBuffer = fs.readFileSync(filePath);
    console.log('PDF file size:', dataBuffer.length, 'bytes');
    
    const pdfData = await pdf(dataBuffer);
    const text = pdfData.text;

    console.log('PDF extraction started...');
    console.log('PDF pages:', pdfData.numpages);
    console.log('Extracted text length:', text.length);
    console.log('Raw extracted text:', text);
    
    // Use the enhanced extraction function for all data
    const extractedData = extractInformationFromText(text);
    
    // Generate unique quotation number if not found in PDF
    if (!extractedData.quotationNumber) {
      extractedData.quotationNumber = `SQ-${new Date().getFullYear()}-${String(Math.floor(Date.now() / 1000) % 10000).padStart(4, '0')}`;
    }

    console.log('Final equipment extracted:', extractedData.equipment?.length || 0, 'items');

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.status(200).json({
      success: true,
      data: extractedData,
      rawText: text
    });

  } catch (error) {
    console.error('PDF extraction error:', error);
    res.status(500).json({ 
      message: 'Error extracting data from PDF',
      error: error.message 
    });
  }
};

// Extract data from scanned image using OCR
export const extractScanData = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    
    console.log('Processing scanned image:', filePath);
    console.log('File size:', fs.statSync(filePath).size, 'bytes');
    
    // Clean up uploaded file
    fs.unlinkSync(filePath);
    
    res.status(501).json({
      success: false,
      message: 'OCR functionality not implemented yet. Please upload PDF files for accurate data extraction.',
      error: 'Image OCR processing requires additional setup with libraries like Tesseract.js or Google Vision API'
    });

  } catch (error) {
    console.error('Scan extraction error:', error);
    
    // Clean up file if it exists
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      message: 'Error processing scanned document',
      error: error.message 
    });
  }
};

// FULLY DYNAMIC extraction function - NO hardcoded data
export function extractInformationFromText(text) {
  const data = {};

  console.log('=== DYNAMIC EXTRACTION STARTED ===');
  console.log('Input text length:', text.length);
  console.log('First 500 chars:', text.substring(0, 500));

  // Extract client name - multiple patterns
  const namePatterns = [
    /(?:TO:|Customer:|Name:|Bill To:|Client:)\s*([A-Za-z\s]+)/i,
    /Mr\.?\s+([A-Za-z\s]+)/i,
    /Ms\.?\s+([A-Za-z\s]+)/i,
    /([A-Z][a-z]+ [A-Z][a-z]+)/
  ];

  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match && match[1].trim().length > 2) {
      data.clientName = match[1].trim();
      console.log('Found client name:', data.clientName);
      break;
    }
  }

  // Extract email
  const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/;
  const emailMatch = text.match(emailPattern);
  if (emailMatch) {
    data.email = emailMatch[1];
    console.log('Found email:', data.email);
  }

  // Extract phone number - enhanced patterns
  const phonePatterns = [
    /(?:Phone|Mobile|Contact|Tel)[\s:]+(\+?91[\s-]?[6-9]\d{9})/i,
    /(\+91[\s-]?[6-9]\d{9})/,
    /([6-9]\d{9})/
  ];

  for (const pattern of phonePatterns) {
    const match = text.match(pattern);
    if (match) {
      let phone = match[1].replace(/\s+/g, '').replace(/[()-]/g, '');
      if (!phone.startsWith('+91')) {
        phone = '+91' + phone.replace(/^91/, '');
      }
      data.phone = phone;
      console.log('Found phone:', data.phone);
      break;
    }
  }

  // Extract address
  const addressPatterns = [
    /(?:Address|Add)[\s:]+([^\n]+)/i,
    /(?:Bill To|Ship To)[\s:]*([^\n]+)/i
  ];

  for (const pattern of addressPatterns) {
    const match = text.match(pattern);
    if (match && match[1].trim().length > 10) {
      data.address = match[1].trim();
      console.log('Found address:', data.address);
      break;
    }
  }

  // Extract quotation number
  const quotationPatterns = [
    /(?:Quotation No|Quote No|Invoice No)[\s.:]*([A-Z0-9-]+)/i,
    /([A-Z]{2,3}-\d{4}-\d{4})/,
    /([A-Z]+\d+-\d{4}-\d{4})/
  ];

  for (const pattern of quotationPatterns) {
    const match = text.match(pattern);
    if (match) {
      data.quotationNumber = match[1];
      console.log('Found quotation number:', data.quotationNumber);
      break;
    }
  }

  // Extract system capacity
  const capacityMatch = text.match(/(\d+(?:\.\d+)?\s*(?:kW|KW|kw))/i);
  if (capacityMatch) {
    data.systemCapacity = capacityMatch[1];
    console.log('Found system capacity:', data.systemCapacity);
  }

  // Extract vendor name
  const vendorPatterns = [
    /FROM[\s:]+([A-Za-z\s&]+)/i,
    /(?:Company|Vendor|Supplier)[\s:]+([A-Za-z\s&]+)/i
  ];

  for (const pattern of vendorPatterns) {
    const match = text.match(pattern);
    if (match && match[1].trim().length > 2) {
      data.vendorName = match[1].trim();
      console.log('Found vendor name:', data.vendorName);
      break;
    }
  }

  // DYNAMIC Equipment extraction - NO hardcoded data
  data.equipment = [];
  
  console.log('Starting dynamic equipment extraction...');
  
  const lines = text.split('\n');
  console.log('Total lines:', lines.length);
  
  lines.forEach((line, index) => {
    const trimmedLine = line.trim();
    
    // Skip empty lines and headers
    if (!trimmedLine || 
        trimmedLine.match(/^(S\.?No|Sr\.?No|#|Items?|Description|Type|Qty|Quantity|Unit|Rate|Price|Dis|Discount|GST|Tax|Amount|Total)\s*$/i) ||
        trimmedLine.match(/^[-=_\s]+$/) ||
        trimmedLine.length < 10) {
      return;
    }
    
    console.log(`Processing line ${index}: "${trimmedLine}"`);
    
    // Pattern 1: Full table format - Serial# Item Brand Qty Unit Rate Discount GST Amount
    let match = trimmedLine.match(/^(\d+)\s+(.+?)\s+([A-Za-z]+)\s+(\d+(?:\.\d+)?)\s+([A-Za-z]+)\s+(\d+(?:,\d+)*(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%?)\s+(\d+(?:,\d+)*(?:\.\d+)?)/);
    
    if (match) {
      const item = {
        item: match[2].trim(),
        brand: match[3].trim(),
        quantity: parseFloat(match[4]) || 1,
        unit: match[5].trim(),
        rate: parseFloat(match[6].replace(/,/g, '')) || 0,
        discount: parseFloat(match[7]) || 0,
        gst: { 
          rate: parseFloat(match[8].replace('%', '')) || 18,
          amount: 0
        },
        amount: parseFloat(match[9].replace(/,/g, '')) || 0
      };
      
      // Calculate GST amount
      if (item.gst.rate > 0 && item.amount > 0) {
        item.gst.amount = (item.amount * item.gst.rate) / (100 + item.gst.rate);
      }
      
      data.equipment.push(item);
      console.log('Added full format item:', item);
      return;
    }
    
    // Pattern 2: Simpler format - Serial# Item Numbers...
    match = trimmedLine.match(/^(\d+)\s+(.+?)\s+(\d+(?:,\d+)*(?:\.\d+)?)\s+(\d+(?:,\d+)*(?:\.\d+)?)\s+(\d+(?:,\d+)*(?:\.\d+)?)\s+(\d+(?:,\d+)*(?:\.\d+)?)/);
    
    if (match) {
      const numbers = [match[3], match[4], match[5], match[6]].map(n => parseFloat(n.replace(/,/g, '')));
      
      const item = {
        item: match[2].trim(),
        brand: 'Generic',
        quantity: numbers[0] || 1,
        unit: 'Pcs',
        rate: numbers[1] || 0,
        discount: 0,
        gst: { 
          rate: 18,
          amount: 0
        },
        amount: numbers[numbers.length - 1] || (numbers[0] * numbers[1])
      };
      
      // Calculate GST
      if (item.amount > 0) {
        item.gst.amount = (item.amount * item.gst.rate) / (100 + item.gst.rate);
      }
      
      data.equipment.push(item);
      console.log('Added simple format item:', item);
      return;
    }
    
    // Pattern 3: Any line starting with number and containing equipment keywords
    if (trimmedLine.match(/^\d+/) && 
        trimmedLine.match(/(?:panel|inverter|battery|cable|mounting|structure|installation|breaker|frame|wire|mcb|earthing|meter|junction|box|conduit|solar)/i)) {
      
      const allNumbers = trimmedLine.match(/\d+(?:,\d+)*(?:\.\d+)?/g) || [];
      
      if (allNumbers.length >= 3) {
        // Extract text part (remove numbers)
        let textPart = trimmedLine.replace(/^\d+\s*/, ''); // Remove leading number
        textPart = textPart.replace(/\d+(?:,\d+)*(?:\.\d+)?%?/g, ' '); // Remove all numbers
        textPart = textPart.replace(/[^a-zA-Z\s]/g, ' ').replace(/\s+/g, ' ').trim();
        
        if (textPart.length > 5) {
          const cleanNumbers = allNumbers.slice(1).map(n => parseFloat(n.replace(/[,%]/g, '')));
          
          const item = {
            item: textPart,
            brand: 'Generic',
            quantity: cleanNumbers[0] || 1,
            unit: 'Pcs',
            rate: cleanNumbers[1] || 0,
            discount: 0,
            gst: { 
              rate: 18,
              amount: 0
            },
            amount: cleanNumbers[cleanNumbers.length - 1] || (cleanNumbers[0] * cleanNumbers[1])
          };
          
          // Calculate GST amount
          if (item.gst.rate > 0 && item.amount > 0) {
            item.gst.amount = (item.amount * item.gst.rate) / (100 + item.gst.rate);
          }
          
          data.equipment.push(item);
          console.log('Added keyword-based item:', item);
        }
      }
    }
  });
  
  console.log('Final equipment array:', data.equipment.length, 'items');

  // Calculate totals
  data.totalAmount = data.equipment.reduce((sum, item) => sum + item.amount, 0);
  
  data.gstDetails = {
    sgst: data.equipment.reduce((sum, item) => sum + (item.gst.amount / 2), 0),
    cgst: data.equipment.reduce((sum, item) => sum + (item.gst.amount / 2), 0),
    total: data.equipment.reduce((sum, item) => sum + item.gst.amount, 0)
  };

  console.log('=== DYNAMIC EXTRACTION COMPLETED ===');
  console.log('Extracted data summary:', {
    clientName: data.clientName,
    email: data.email,
    phone: data.phone,
    equipmentCount: data.equipment.length,
    totalAmount: data.totalAmount
  });

  return data;
}

export const uploadMiddleware = upload.single('document');
