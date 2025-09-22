import fs from 'fs';
import FormData from 'form-data';
import fetch from 'node-fetch';

async function testRealPDF() {
  try {
    console.log('Testing real PDF upload...\n');
    
    // Test with the second uploaded PDF file
    const pdfPath = '/Users/shradha/Downloads/Archive (7)/server/uploads/document-1757744203214-332144755.pdf';
    
    if (!fs.existsSync(pdfPath)) {
      console.log('PDF file not found at:', pdfPath);
      console.log('Please check the path or copy your PDF to the project folder');
      return;
    }
    
    const form = new FormData();
    form.append('document', fs.createReadStream(pdfPath), {
      filename: 'wuuu.pdf',
      contentType: 'application/pdf'
    });
    
    console.log('Uploading PDF to server...');
    
    const response = await fetch('http://localhost:5000/api/documents/extract', {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });
    
    const result = await response.json();
    
    console.log('Response Status:', response.status);
    
    if (result.success) {
      console.log('\n✅ PDF EXTRACTION SUCCESS!');
      console.log('Client Name:', result.data.clientName);
      console.log('Phone:', result.data.phone);
      console.log('Email:', result.data.email);
      console.log('System Capacity:', result.data.systemCapacity);
      console.log('Equipment Items Found:', result.data.equipment?.length || 0);
      
      if (result.data.equipment && result.data.equipment.length > 0) {
        console.log('\n📋 Extracted Equipment:');
        result.data.equipment.forEach((item, index) => {
          console.log(`${index + 1}. ${item.item}`);
          console.log(`   Brand: ${item.brand}`);
          console.log(`   Quantity: ${item.quantity} ${item.unit}`);
          console.log(`   Rate: ₹${item.rate}`);
          console.log(`   Amount: ₹${item.amount}`);
          console.log('');
        });
        console.log('💰 Total Amount: ₹' + result.data.totalAmount);
      } else {
        console.log('\n⚠️ No equipment items extracted');
        console.log('Raw text preview:', result.rawText?.substring(0, 500));
      }
    } else {
      console.log('\n❌ EXTRACTION FAILED');
      console.log('Error:', result.message);
      console.log('Details:', result.error);
    }
    
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testRealPDF();
