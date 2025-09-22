#!/usr/bin/env python3
"""
Simple script to convert HTML to PDF using weasyprint
Install: pip install weasyprint
"""

import weasyprint
import os

def generate_pdf():
    try:
        # Read HTML file
        html_file = 'API_Documentation.html'
        pdf_file = 'Accountill_API_Documentation.pdf'
        
        if not os.path.exists(html_file):
            print(f"Error: {html_file} not found!")
            return
        
        # Convert HTML to PDF
        html_doc = weasyprint.HTML(filename=html_file)
        html_doc.write_pdf(pdf_file)
        
        print(f"PDF generated successfully: {pdf_file}")
        
    except ImportError:
        print("Error: weasyprint not installed!")
        print("Install it with: pip install weasyprint")
    except Exception as e:
        print(f"Error generating PDF: {e}")

if __name__ == "__main__":
    generate_pdf()
