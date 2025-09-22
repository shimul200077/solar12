# WhatsApp Business API Setup Guide (FREE)

## Overview
Your solar quotation system now uses Meta's WhatsApp Business API instead of Twilio. This is completely FREE for up to 1000 conversations per month.

## Setup Steps

### 1. Create Meta Developer Account
1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Create a developer account or login
3. Create a new app and select "Business" type

### 2. Add WhatsApp Product
1. In your app dashboard, click "Add Product"
2. Select "WhatsApp" and click "Set Up"
3. Follow the setup wizard

### 3. Get Required Credentials
After setup, you'll get:
- **Access Token**: Found in WhatsApp > Getting Started
- **Phone Number ID**: Found in WhatsApp > Getting Started

### 4. Configure Environment Variables
Create a `.env` file in your server directory:

```bash
# Meta WhatsApp Business API Configuration (FREE)
WHATSAPP_ACCESS_TOKEN=your_actual_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_actual_phone_number_id_here

# Other existing variables...
MONGODB_URI=your_mongodb_connection_string
PORT=5000
```

### 5. Test Your Setup
1. Start your server: `npm start`
2. Use the WhatsApp button in your quotation system
3. Enter a phone number (format: 919876543210 - without +)
4. The PDF quotation will be sent via WhatsApp

## Features
- ✅ FREE up to 1000 conversations/month
- ✅ Professional PDF attachments
- ✅ Rich formatted messages with emojis
- ✅ Automatic media upload and delivery
- ✅ Message delivery status tracking

## Phone Number Format
- Input: `+919876543210` or `919876543210`
- System automatically handles the format conversion

## API Endpoints
- **Send Quotation**: `POST /api/whatsapp/send-quotation`

## Troubleshooting
1. **Invalid credentials**: Check your access token and phone number ID
2. **Phone number error**: Ensure number includes country code
3. **PDF not sending**: Check server logs for media upload errors

## Cost Comparison
- **Twilio**: $0.005 per message + setup fees
- **Meta WhatsApp Business API**: FREE for first 1000 conversations/month

Your system is now ready to send professional quotations via WhatsApp for FREE! 🚀
