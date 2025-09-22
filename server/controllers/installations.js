import InstallationModel from '../models/InstallationModel.js'
import OrderModel from '../models/OrderModel.js'
import ClientModel from '../models/ClientModel.js'

// Get all installations
export const getInstallations = async (req, res) => {
    try {
        const { status, customer, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (status) filter.status = status
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (startDate && endDate) {
            filter.scheduledDate = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const installations = await InstallationModel.find(filter)
            .populate('orderId', 'orderNumber pricing')
            .populate('customer.customerId', 'name email phone')
            .sort({ scheduledDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await InstallationModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: installations,
            pagination: {
                current: page,
                pages: Math.ceil(total / limit),
                total
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get installation by ID
export const getInstallationById = async (req, res) => {
    try {
        const installation = await InstallationModel.findById(req.params.id)
            .populate('orderId')
            .populate('customer.customerId')

        if (!installation) {
            return res.status(404).json({ success: false, message: 'Installation not found' })
        }
        res.status(200).json({ success: true, data: installation })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new installation
export const createInstallation = async (req, res) => {
    try {
        const installationData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const installation = new InstallationModel(installationData)
        await installation.save()

        // Update order installation status
        if (installation.orderId) {
            await OrderModel.findByIdAndUpdate(installation.orderId, {
                'installation.status': 'Scheduled',
                'installation.scheduledDate': installation.scheduledDate,
                status: 'Installation Scheduled'
            })
        }
        
        res.status(201).json({
            success: true,
            message: 'Installation scheduled successfully',
            data: installation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update installation
export const updateInstallation = async (req, res) => {
    try {
        const installation = await InstallationModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!installation) {
            return res.status(404).json({ success: false, message: 'Installation not found' })
        }

        // Update order status based on installation status
        if (installation.orderId) {
            let orderStatus = 'Installation Scheduled'
            if (installation.status === 'In Progress') {
                orderStatus = 'Installation In Progress'
            } else if (installation.status === 'Completed') {
                orderStatus = 'Completed'
            }

            await OrderModel.findByIdAndUpdate(installation.orderId, {
                status: orderStatus,
                'installation.status': installation.status,
                'installation.actualDate': installation.actualEndDate
            })
        }
        
        res.status(200).json({
            success: true,
            message: 'Installation updated successfully',
            data: installation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update installation progress
export const updateInstallationProgress = async (req, res) => {
    try {
        const { step, status, notes, images } = req.body
        
        const installation = await InstallationModel.findById(req.params.id)
        if (!installation) {
            return res.status(404).json({ success: false, message: 'Installation not found' })
        }

        // Find existing progress step or create new one
        const existingStepIndex = installation.progress.findIndex(p => p.step === step)
        
        if (existingStepIndex >= 0) {
            installation.progress[existingStepIndex] = {
                step,
                status,
                completedAt: status === 'Completed' ? new Date() : installation.progress[existingStepIndex].completedAt,
                notes,
                images: images || installation.progress[existingStepIndex].images
            }
        } else {
            installation.progress.push({
                step,
                status,
                completedAt: status === 'Completed' ? new Date() : null,
                notes,
                images: images || []
            })
        }

        await installation.save()
        
        res.status(200).json({
            success: true,
            message: 'Installation progress updated successfully',
            data: installation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Add quality check
export const addQualityCheck = async (req, res) => {
    try {
        const { checkPoint, status, checkedBy, notes } = req.body
        
        const installation = await InstallationModel.findByIdAndUpdate(
            req.params.id,
            {
                $push: {
                    qualityChecks: {
                        checkPoint,
                        status,
                        checkedBy,
                        checkedAt: new Date(),
                        notes
                    }
                }
            },
            { new: true }
        )
        
        if (!installation) {
            return res.status(404).json({ success: false, message: 'Installation not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Quality check added successfully',
            data: installation
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Generate completion certificate
export const generateCompletionCertificate = async (req, res) => {
    try {
        const installation = await InstallationModel.findById(req.params.id)
            .populate('orderId')
            .populate('customer.customerId')

        if (!installation) {
            return res.status(404).json({ success: false, message: 'Installation not found' })
        }

        if (installation.status !== 'Completed') {
            return res.status(400).json({ 
                success: false, 
                message: 'Installation must be completed to generate certificate' 
            })
        }

        const certificateNumber = `CERT-${installation.installationNumber}-${Date.now()}`
        
        installation.completionCertificate = {
            generated: true,
            generatedAt: new Date(),
            certificateNumber
        }

        // Set warranty dates
        installation.warranty = {
            startDate: new Date(),
            endDate: new Date(Date.now() + 25 * 365 * 24 * 60 * 60 * 1000), // 25 years
            terms: 'Standard solar panel warranty - 25 years performance guarantee'
        }

        await installation.save()
        
        res.status(200).json({
            success: true,
            message: 'Completion certificate generated successfully',
            data: {
                certificateNumber,
                installation
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get installation statistics
export const getInstallationStatistics = async (req, res) => {
    try {
        const stats = await InstallationModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ])

        const monthlyStats = await InstallationModel.aggregate([
            {
                $match: {
                    scheduledDate: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    scheduled: { $sum: 1 },
                    completed: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0]
                        }
                    }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                statusWise: stats,
                monthly: monthlyStats[0] || { scheduled: 0, completed: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}
