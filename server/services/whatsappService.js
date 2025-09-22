import axios from 'axios'
import FormData from 'form-data'
import fs from 'fs'

class WhatsAppService {
    constructor() {
        this.baseURL = 'https://graph.facebook.com/v18.0'
        this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
        this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN
        this.businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID
    }

    // Send text message
    async sendTextMessage(to, message) {
        try {
            const url = `${this.baseURL}/${this.phoneNumberId}/messages`
            
            const data = {
                messaging_product: 'whatsapp',
                to: to,
                type: 'text',
                text: {
                    body: message
                }
            }

            const response = await axios.post(url, data, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                }
            })

            return {
                success: true,
                messageId: response.data.messages[0].id,
                data: response.data
            }
        } catch (error) {
            console.error('WhatsApp Text Message Error:', error.response?.data || error.message)
            return {
                success: false,
                error: error.response?.data?.error || error.message
            }
        }
    }

    // Send document (PDF)
    async sendDocument(to, documentBuffer, filename, caption = '') {
        try {
            // First upload the media
            const mediaId = await this.uploadMedia(documentBuffer, filename, 'application/pdf')
            
            if (!mediaId) {
                throw new Error('Failed to upload document to WhatsApp')
            }

            const url = `${this.baseURL}/${this.phoneNumberId}/messages`
            
            const data = {
                messaging_product: 'whatsapp',
                to: to,
                type: 'document',
                document: {
                    id: mediaId,
                    filename: filename,
                    caption: caption
                }
            }

            const response = await axios.post(url, data, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                }
            })

            return {
                success: true,
                messageId: response.data.messages[0].id,
                mediaId: mediaId,
                data: response.data
            }
        } catch (error) {
            console.error('WhatsApp Document Error:', error.response?.data || error.message)
            return {
                success: false,
                error: error.response?.data?.error || error.message
            }
        }
    }

    // Upload media to WhatsApp
    async uploadMedia(buffer, filename, mimeType) {
        try {
            const url = `${this.baseURL}/${this.phoneNumberId}/media`
            
            const formData = new FormData()
            formData.append('messaging_product', 'whatsapp')
            formData.append('file', buffer, {
                filename: filename,
                contentType: mimeType
            })
            formData.append('type', mimeType)

            const response = await axios.post(url, formData, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    ...formData.getHeaders()
                }
            })

            return response.data.id
        } catch (error) {
            console.error('WhatsApp Media Upload Error:', error.response?.data || error.message)
            return null
        }
    }

    // Send template message
    async sendTemplateMessage(to, templateName, languageCode = 'en', parameters = []) {
        try {
            const url = `${this.baseURL}/${this.phoneNumberId}/messages`
            
            const data = {
                messaging_product: 'whatsapp',
                to: to,
                type: 'template',
                template: {
                    name: templateName,
                    language: {
                        code: languageCode
                    },
                    components: parameters.length > 0 ? [{
                        type: 'body',
                        parameters: parameters.map(param => ({
                            type: 'text',
                            text: param
                        }))
                    }] : []
                }
            }

            const response = await axios.post(url, data, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                }
            })

            return {
                success: true,
                messageId: response.data.messages[0].id,
                data: response.data
            }
        } catch (error) {
            console.error('WhatsApp Template Error:', error.response?.data || error.message)
            return {
                success: false,
                error: error.response?.data?.error || error.message
            }
        }
    }

    // Send invoice via WhatsApp
    async sendInvoice(to, invoice, pdfBuffer, settings) {
        try {
            const filename = `Invoice-${invoice.invoiceNumber}.pdf`
            
            // Send document first
            const documentResult = await this.sendDocument(
                to, 
                pdfBuffer, 
                filename,
                `Invoice ${invoice.invoiceNumber} from ${settings.company?.name || 'Your Company'}`
            )

            if (!documentResult.success) {
                return documentResult
            }

            // Send follow-up text message with details
            const message = `📄 *Invoice ${invoice.invoiceNumber}*\n\n` +
                          `Dear ${invoice.client?.name || 'Customer'},\n\n` +
                          `Your invoice has been generated with the following details:\n\n` +
                          `💰 *Amount:* ₹${invoice.total}\n` +
                          `📅 *Due Date:* ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}\n` +
                          `📋 *Status:* ${invoice.status.toUpperCase()}\n\n` +
                          `Please review the attached PDF for complete details.\n\n` +
                          `Thank you for your business!\n\n` +
                          `*${settings.company?.name || 'Your Company'}*\n` +
                          `📞 ${settings.company?.phone || ''}\n` +
                          `📧 ${settings.company?.email || ''}`

            const textResult = await this.sendTextMessage(to, message)

            return {
                success: true,
                documentMessageId: documentResult.messageId,
                textMessageId: textResult.messageId,
                mediaId: documentResult.mediaId
            }
        } catch (error) {
            console.error('WhatsApp Invoice Send Error:', error)
            return {
                success: false,
                error: error.message
            }
        }
    }

    // Send quotation via WhatsApp
    async sendQuotation(to, quotation, pdfBuffer, settings) {
        try {
            const filename = `Quotation-${quotation.quotationNumber}.pdf`
            
            // Send document first
            const documentResult = await this.sendDocument(
                to, 
                pdfBuffer, 
                filename,
                `Quotation ${quotation.quotationNumber} from ${settings.company?.name || 'Your Company'}`
            )

            if (!documentResult.success) {
                return documentResult
            }

            // Send follow-up text message with details
            const message = `📋 *Quotation ${quotation.quotationNumber}*\n\n` +
                          `Dear ${quotation.customer?.name || 'Customer'},\n\n` +
                          `We have prepared a quotation for your solar installation requirements:\n\n` +
                          `💰 *Total Amount:* ₹${quotation.total}\n` +
                          `⚡ *System Capacity:* ${quotation.items?.reduce((sum, item) => sum + (item.quantity || 0), 0)} units\n` +
                          `📅 *Valid Until:* ${new Date(quotation.validUntil).toLocaleDateString('en-IN')}\n` +
                          `📋 *Status:* ${quotation.status.toUpperCase()}\n\n` +
                          `Please review the attached PDF for complete details and specifications.\n\n` +
                          `For any queries, feel free to contact us.\n\n` +
                          `*${settings.company?.name || 'Your Company'}*\n` +
                          `📞 ${settings.company?.phone || ''}\n` +
                          `📧 ${settings.company?.email || ''}`

            const textResult = await this.sendTextMessage(to, message)

            return {
                success: true,
                documentMessageId: documentResult.messageId,
                textMessageId: textResult.messageId,
                mediaId: documentResult.mediaId
            }
        } catch (error) {
            console.error('WhatsApp Quotation Send Error:', error)
            return {
                success: false,
                error: error.message
            }
        }
    }

    // Send payment reminder
    async sendPaymentReminder(to, invoice, settings) {
        try {
            const daysOverdue = Math.floor((new Date() - new Date(invoice.dueDate)) / (1000 * 60 * 60 * 24))
            const isOverdue = daysOverdue > 0

            const message = `🔔 *Payment Reminder*\n\n` +
                          `Dear ${invoice.client?.name || 'Customer'},\n\n` +
                          `This is a ${isOverdue ? 'overdue' : 'friendly'} reminder for your pending invoice:\n\n` +
                          `📄 *Invoice:* ${invoice.invoiceNumber}\n` +
                          `💰 *Amount:* ₹${invoice.total}\n` +
                          `📅 *Due Date:* ${new Date(invoice.dueDate).toLocaleDateString('en-IN')}\n` +
                          `${isOverdue ? `⚠️ *Overdue by:* ${daysOverdue} days\n` : ''}\n` +
                          `Please make the payment at your earliest convenience.\n\n` +
                          `For any queries regarding this invoice, please contact us.\n\n` +
                          `*${settings.company?.name || 'Your Company'}*\n` +
                          `📞 ${settings.company?.phone || ''}\n` +
                          `📧 ${settings.company?.email || ''}`

            return await this.sendTextMessage(to, message)
        } catch (error) {
            console.error('WhatsApp Payment Reminder Error:', error)
            return {
                success: false,
                error: error.message
            }
        }
    }

    // Send installation update
    async sendInstallationUpdate(to, installation, settings) {
        try {
            const statusEmoji = {
                'scheduled': '📅',
                'in_progress': '🔧',
                'completed': '✅',
                'on_hold': '⏸️',
                'cancelled': '❌'
            }

            const message = `${statusEmoji[installation.status] || '📋'} *Installation Update*\n\n` +
                          `Dear ${installation.customer?.name || 'Customer'},\n\n` +
                          `Your solar installation status has been updated:\n\n` +
                          `🏠 *Site:* ${installation.siteDetails?.address || 'Your Location'}\n` +
                          `📋 *Status:* ${installation.status.toUpperCase().replace('_', ' ')}\n` +
                          `👥 *Team:* ${installation.assignedTeam?.join(', ') || 'TBD'}\n` +
                          `📅 *Progress:* ${installation.progressPercentage || 0}%\n` +
                          `${installation.estimatedCompletion ? `🎯 *Expected Completion:* ${new Date(installation.estimatedCompletion).toLocaleDateString('en-IN')}\n` : ''}\n` +
                          `${installation.notes ? `📝 *Notes:* ${installation.notes}\n` : ''}\n` +
                          `We will keep you updated on the progress.\n\n` +
                          `*${settings.company?.name || 'Your Company'}*\n` +
                          `📞 ${settings.company?.phone || ''}`

            return await this.sendTextMessage(to, message)
        } catch (error) {
            console.error('WhatsApp Installation Update Error:', error)
            return {
                success: false,
                error: error.message
            }
        }
    }

    // Validate phone number format
    validatePhoneNumber(phoneNumber) {
        // Remove all non-digit characters
        const cleaned = phoneNumber.replace(/\D/g, '')
        
        // Check if it's a valid Indian mobile number
        if (cleaned.length === 10 && cleaned.startsWith('9')) {
            return '91' + cleaned // Add country code
        } else if (cleaned.length === 12 && cleaned.startsWith('91')) {
            return cleaned
        } else if (cleaned.length === 13 && cleaned.startsWith('919')) {
            return cleaned.substring(1) // Remove extra 9
        }
        
        return null
    }

    // Check if WhatsApp is configured
    isConfigured() {
        return !!(this.phoneNumberId && this.accessToken && this.businessAccountId)
    }
}

export default new WhatsAppService()
