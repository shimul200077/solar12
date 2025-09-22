// Test the improved PDF extraction with 5 items
import { extractInformationFromText } from './server/controllers/documents.js';
import fs from 'fs';

// Read the test file with 5 items
const testText = fs.readFileSync('./test-5-items.txt', 'utf8');

console.log('Testing PDF extraction with 5 items...\n');
console.log('Input text:');
console.log(testText);
console.log('\n' + '='.repeat(50) + '\n');

// Test the extraction
const result = extractInformationFromText(testText);

console.log('Extraction Results:');
console.log('Client Name:', result.clientName);
console.log('Phone:', result.phone);
console.log('Email:', result.email);
console.log('System Capacity:', result.systemCapacity);
console.log('Equipment Items Found:', result.equipment.length);

console.log('\nExtracted Equipment:');
result.equipment.forEach((item, index) => {
  console.log(`${index + 1}. ${item.item}`);
  console.log(`   Brand: ${item.brand}`);
  console.log(`   Quantity: ${item.quantity} ${item.unit}`);
  console.log(`   Rate: ₹${item.rate}`);
  console.log(`   Amount: ₹${item.amount}`);
  console.log(`   GST: ${item.gst.rate}%`);
  console.log('');
});

console.log('Total Amount:', result.totalAmount);
