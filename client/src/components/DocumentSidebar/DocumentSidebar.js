import React, { useState, useRef } from 'react';
import { Upload, Scan, FileText, X, Check, AlertCircle } from 'lucide-react';
import './DocumentSidebar.css';

const DocumentSidebar = ({ isOpen, onClose, onDataExtracted }) => {
  const API = (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API) || ''
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [extractedData, setExtractedData] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Allow both PDF and image files
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setUploadStatus('केवल PDF या Image फाइलें अपलोड करें (PDF, JPG, PNG)');
      return;
    }

    setIsUploading(true);
    setUploadStatus(file.type === 'application/pdf' ? 'PDF अपलोड हो रही है...' : 'Image अपलोड हो रही है...');

    const formData = new FormData();
    formData.append('document', file);

    try {
      // Use different endpoint based on file type
      const endpoint = file.type === 'application/pdf' ? '/api/documents/extract' : '/api/documents/scan-extract';
      
      const response = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        setExtractedData(result.data);
        setUploadStatus('डेटा सफलतापूर्वक निकाला गया');
        onDataExtracted(result.data);
      } else {
        setUploadStatus(`डेटा निकालने में त्रुटि: ${result.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus(`अपलोड में त्रुटि: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const startScanning = async () => {
    try {
      setIsScanning(true);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Camera access error:', error);
      setUploadStatus('कैमरा एक्सेस नहीं मिला');
      setIsScanning(false);
    }
  };

  const captureDocument = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    // Convert canvas to blob
    canvas.toBlob(async (blob) => {
      const formData = new FormData();
      formData.append('document', blob, 'scanned-document.jpg');

      setUploadStatus('स्कैन किया गया डॉक्यूमेंट प्रोसेस हो रहा है...');

      try {
        const response = await fetch(`${API}/api/documents/scan-extract`, {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (response.ok) {
          setExtractedData(result.data);
          setUploadStatus('स्कैन सफल');
          onDataExtracted(result.data);
          stopScanning();
        } else {
          setUploadStatus('स्कैन प्रोसेसिंग में त्रुटि');
        }
      } catch (error) {
        console.error('Scan processing error:', error);
        setUploadStatus('स्कैन प्रोसेसिंग में त्रुटि');
      }
    }, 'image/jpeg', 0.8);
  };

  const stopScanning = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsScanning(false);
  };

  const clearData = () => {
    setExtractedData(null);
    setUploadStatus('');
  };

  const feedDataToQuotation = () => {
    if (extractedData) {
      // Save to scanned documents list
      const existingDocs = JSON.parse(localStorage.getItem('scannedDocuments') || '[]');
      const newDocument = {
        ...extractedData,
        uploadedAt: new Date().toISOString(),
        id: Date.now()
      };
      
      existingDocs.push(newDocument);
      localStorage.setItem('scannedDocuments', JSON.stringify(existingDocs));
      
      // Prepare data for quotation form with extracted table data
      const quotationPreFillData = {
        clientName: extractedData.clientName || '',
        clientEmail: extractedData.email || '',
        clientPhone: extractedData.phone || '',
        address: extractedData.address || '',
        quotationNo: extractedData.quotationNo || `SQ-2025-${String(Math.floor(Date.now() / 1000) % 10000).padStart(4, '0')}`,
        date: extractedData.date || new Date().toISOString().split('T')[0],
        systemCapacity: extractedData.systemCapacity || '',
        equipment: extractedData.equipment || [],
        totalAmount: extractedData.totalAmount || 0,
        gstRate: extractedData.gstRate || '',
        gstDetails: extractedData.gstDetails || {},
        vendorName: extractedData.vendorName || 'Adroit Solar Solutions',
        scanId: `UPLOAD_${Date.now()}`,
        timestamp: Date.now()
      };
      
      // Store for quotation form
      localStorage.setItem('quotationPreFill', JSON.stringify(quotationPreFillData));
      
      // Show success message and navigate
      setUploadStatus('डेटा सफलतापूर्वक extract हो गया! Quotation form पर जा रहे हैं...');
      
      // Navigate to quotation form after a short delay
      setTimeout(() => {
        window.location.href = '/solar-quotation-commercial';
      }, 1500);
      
      // Clear current data
      setExtractedData(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="document-sidebar-overlay">
      <div className="document-sidebar">
        <div className="sidebar-header">
          <h3>डॉक्यूमेंट अपलोड / स्कैन</h3>
          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-content">
          {!isScanning && (
            <>
              <div className="upload-section">
                <h4>PDF/Image अपलोड करें</h4>
                <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={40} />
                  <p>PDF या Image फाइल अपलोड करने के लिए क्लिक करें</p>
                  <small>समर्थित फॉर्मेट: PDF, JPG, PNG</small>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.gif"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                </div>
              </div>

              <div className="scan-section">
                <h4>डॉक्यूमेंट स्कैन करें</h4>
                <button className="scan-btn" onClick={startScanning}>
                  <Scan size={20} />
                  स्कैन शुरू करें
                </button>
              </div>
            </>
          )}

          {isScanning && (
            <div className="scanning-section">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="camera-preview"
              />
              <canvas ref={canvasRef} style={{ display: 'none' }} />
              <div className="scan-controls">
                <button className="capture-btn" onClick={captureDocument}>
                  <FileText size={20} />
                  कैप्चर करें
                </button>
                <button className="stop-scan-btn" onClick={stopScanning}>
                  <X size={20} />
                  बंद करें
                </button>
              </div>
            </div>
          )}

          {uploadStatus && (
            <div className={`status-message ${uploadStatus.includes('त्रुटि') ? 'error' : 'success'}`}>
              {uploadStatus.includes('त्रुटि') ? (
                <AlertCircle size={16} />
              ) : (
                <Check size={16} />
              )}
              {uploadStatus}
            </div>
          )}

          {isUploading && (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          )}

          {extractedData && (
            <div className="extracted-data">
              <h4>निकाला गया डेटा</h4>
              <div className="data-preview">
                {extractedData.clientName && (
                  <div className="data-item">
                    <strong>क्लाइंट नाम:</strong> {extractedData.clientName}
                  </div>
                )}
                {extractedData.email && (
                  <div className="data-item">
                    <strong>ईमेल:</strong> {extractedData.email}
                  </div>
                )}
                {extractedData.phone && (
                  <div className="data-item">
                    <strong>फोन:</strong> {extractedData.phone}
                  </div>
                )}
                {extractedData.address && (
                  <div className="data-item">
                    <strong>पता:</strong> {extractedData.address}
                  </div>
                )}
                {extractedData.equipment && extractedData.equipment.length > 0 && (
                  <div className="data-item">
                    <strong>उपकरण:</strong> {extractedData.equipment.length} आइटम मिले
                  </div>
                )}
                {extractedData.systemCapacity && (
                  <div className="data-item">
                    <strong>सिस्टम क्षमता:</strong> {extractedData.systemCapacity}
                  </div>
                )}
                {extractedData.totalAmount && (
                  <div className="data-item">
                    <strong>कुल राशि:</strong> ₹{extractedData.totalAmount.toLocaleString('en-IN')}
                  </div>
                )}
                {extractedData.quotationNo && (
                  <div className="data-item">
                    <strong>कोटेशन नंबर:</strong> {extractedData.quotationNo}
                  </div>
                )}
              </div>
              
              <div className="data-actions">
                <button className="feed-btn" onClick={feedDataToQuotation}>
                  <FileText size={16} />
                  Quotation Form में भेजें
                </button>
                <button className="clear-btn" onClick={clearData}>
                  <X size={16} />
                  क्लियर करें
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentSidebar;
