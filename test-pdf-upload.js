import fs from 'fs';
import FormData from 'form-data';
import fetch from 'node-fetch';

// Test PDF upload to the server
async function testPDFUpload() {
  try {
    console.log('Testing PDF upload to server...\n');
    
    // Create a simple test PDF content as text file for now
    const testContent = `SOLAR QUOTATION

Quotation No: SQ-2025-1234
Date: 15/01/2025

TO:
Rajesh Kumar
Phone: +91 9876543210
Email: rajesh.kumar@email.com
Address: 123 Green Avenue, Sector 15, Noida, Uttar Pradesh 201301

FROM:
Adroit Solar Solutions

System Specifications:
Solar System Capacity: 5 kW

Equipment Details:
# Items Type Qty Unit Rate Dis GST Amount
1 Solar Panel 540W Mono Luminous 10 Pcs 15000 0 18% 177000
2 String Inverter 5kW Luminous 1 Pcs 45000 0 18% 53100
3 Mounting Structure Galvanized Steel 1 Set 25000 0 18% 29500
4 DC AC Cables Polycab 1 Set 15000 0 18% 17700
5 Installation Service Professional 1 Job 30000 0 18% 35400

Sub Total: ₹270000
SGST 9%: ₹24300
CGST 9%: ₹24300
Grand Total: ₹318600`;

    // Write test content to a temporary file
    fs.writeFileSync('./temp-test.txt', testContent);
    
    // Create form data
    const form = new FormData();
    form.append('document', fs.createReadStream('./temp-test.txt'), {
      filename: 'test-quotation.txt',
      contentType: 'text/plain'
    });
    
    // Make request to server
    const response = await fetch('http://localhost:5000/api/documents/extract', {
      method: 'POST',
      body: form,
      headers: form.getHeaders()
    });
    
    const result = await response.json();
    
    console.log('Server Response Status:', response.status);
    console.log('Server Response:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('\n✅ SUCCESS! PDF extraction working');
      console.log('Client Name:', result.data.clientName);
      console.log('Phone:', result.data.phone);
      console.log('Email:', result.data.email);
      console.log('Equipment Items:', result.data.equipment?.length || 0);
      
      if (result.data.equipment) {
        console.log('\nExtracted Equipment:');
        result.data.equipment.forEach((item, index) => {
          console.log(`${index + 1}. ${item.item} - ₹${item.amount}`);
        });
      }
    } else {
      console.log('\n❌ FAILED! Error:', result.message);
    }
    
    // Clean up
    fs.unlinkSync('./temp-test.txt');
    
  } catch (error) {
    console.error('Test failed:', error.message);
    
    // Clean up on error
    if (fs.existsSync('./temp-test.txt')) {
      fs.unlinkSync('./temp-test.txt');
    }
  }
}

testPDFUpload();
