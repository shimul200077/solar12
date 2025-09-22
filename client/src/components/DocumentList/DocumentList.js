import React, { useState, useEffect } from 'react';
import { Edit, Trash2, Eye, FileText, X } from 'lucide-react';
import './DocumentList.css';

const DocumentList = ({ isOpen, onClose, onEditDocument }) => {
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    // Load documents from localStorage
    const savedDocs = localStorage.getItem('scannedDocuments');
    if (savedDocs) {
      try {
        setDocuments(JSON.parse(savedDocs));
      } catch (error) {
        console.error('Error loading documents:', error);
      }
    }
  }, [isOpen]);

  const handleEdit = (document) => {
    // Store the selected document data for quotation form
    localStorage.setItem('quotationPreFill', JSON.stringify({
      clientName: document.clientName || '',
      clientEmail: document.email || '',
      clientPhone: document.phone || '',
      address: document.address || '',
      quotationNo: document.quotationNo || '',
      date: document.date || '',
      systemCapacity: document.systemCapacity || '',
      equipment: document.equipment || [],
      totalAmount: document.totalAmount || 0,
      gstRate: document.gstRate || '',
      vendorName: document.vendorName || '',
      items: document.items || [],
      notes: document.description || '',
      solarRequirements: document.solarRequirements || []
    }));
    
    // Navigate to housing quotation
    window.location.href = '/solar-quotation-housing';
  };

  const handleDelete = (index) => {
    const updatedDocs = documents.filter((_, i) => i !== index);
    setDocuments(updatedDocs);
    localStorage.setItem('scannedDocuments', JSON.stringify(updatedDocs));
  };

  const handleView = (document) => {
    const details = `
Document Details:

Client Name: ${document.clientName || 'N/A'}
Phone: ${document.phone || 'N/A'}
Email: ${document.email || 'N/A'}
Address: ${document.address || 'N/A'}

Dealer Name: ${document.vendorName || 'Adroit Solar Solutions'}
Quotation No: ${document.quotationNo || 'N/A'}
Date: ${formatDate(document.date)}

System Capacity: ${document.systemCapacity || 'N/A'}
Total Amount: ₹${document.totalAmount ? document.totalAmount.toLocaleString('en-IN') : '0'}
GST Rate: ${document.gstRate || 'N/A'}

Equipment Items: ${document.equipment ? document.equipment.length : 0} items
Description: ${document.description ? document.description.substring(0, 100) + '...' : 'N/A'}
    `.trim();
    
    alert(details);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-IN');
    } catch {
      return dateString;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="document-list-overlay">
      <div className="document-list-container">
        <div className="document-list-header">
          <h2>Scanned Documents</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={24} />
          </button>
        </div>

        <div className="document-list-content">
          {documents.length === 0 ? (
            <div className="no-documents">
              <FileText size={48} color="#ccc" />
              <p>No documents found</p>
              <small>Please scan or upload some documents first</small>
            </div>
          ) : (
            <div className="documents-table-container">
              <table className="documents-table">
                <thead>
                  <tr>
                    <th>Sr.</th>
                    <th>Client Name</th>
                    <th>Dealer Name</th>
                    <th>Quotation No.</th>
                    <th>Date</th>
                    <th>System Capacity</th>
                    <th>Total Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td className="client-name">
                        {doc.clientName || 'N/A'}
                        {doc.phone && (
                          <div className="client-phone">{doc.phone}</div>
                        )}
                      </td>
                      <td>{doc.vendorName || 'Adroit Solar Solutions'}</td>
                      <td>{doc.quotationNo || 'N/A'}</td>
                      <td>{formatDate(doc.date)}</td>
                      <td className="capacity">{doc.systemCapacity || 'N/A'}</td>
                      <td className="amount">
                        {doc.totalAmount ? `₹${doc.totalAmount.toLocaleString('en-IN')}` : 'N/A'}
                      </td>
                      <td className="actions">
                        <button 
                          className="action-btn view-btn"
                          onClick={() => handleView(doc)}
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          className="action-btn edit-btn"
                          onClick={() => handleEdit(doc)}
                          title="Edit Quotation"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          className="action-btn delete-btn"
                          onClick={() => handleDelete(index)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="document-list-footer">
          <p>Total Documents: {documents.length}</p>
          <button className="primary-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default DocumentList;
