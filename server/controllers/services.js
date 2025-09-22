import ServiceModel from '../models/ServiceModel.js'
import InstallationModel from '../models/InstallationModel.js'
import OrderModel from '../models/OrderModel.js'
import ClientModel from '../models/ClientModel.js'

// Get all service requests
export const getServices = async (req, res) => {
    try {
        const { serviceType, status, priority, customer, page = 1, limit = 10, startDate, endDate } = req.query
        
        let filter = {}
        if (serviceType) filter.serviceType = serviceType
        if (status) filter.status = status
        if (priority) filter.priority = priority
        if (customer) filter['customer.name'] = { $regex: customer, $options: 'i' }
        if (startDate && endDate) {
            filter.createdAt = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }

        const services = await ServiceModel.find(filter)
            .populate('customer.customerId', 'name email phone')
            .populate('installationId', 'installationNumber')
            .populate('orderId', 'orderNumber')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await ServiceModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: services,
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

// Get service by ID
export const getServiceById = async (req, res) => {
    try {
        const service = await ServiceModel.findById(req.params.id)
            .populate('customer.customerId')
            .populate('installationId')
            .populate('orderId')

        if (!service) {
            return res.status(404).json({ success: false, message: 'Service request not found' })
        }
        res.status(200).json({ success: true, data: service })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new service request
export const createService = async (req, res) => {
    try {
        const serviceData = {
            ...req.body,
            createdBy: req.user?.id || 'system'
        }

        const service = new ServiceModel(serviceData)
        await service.save()
        
        res.status(201).json({
            success: true,
            message: 'Service request created successfully',
            data: service
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update service request
export const updateService = async (req, res) => {
    try {
        const service = await ServiceModel.findByIdAndUpdate(
            req.params.id,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service request not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Service request updated successfully',
            data: service
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Assign service to technician
export const assignService = async (req, res) => {
    try {
        const { assignedTo, scheduledDate, notes } = req.body
        
        const service = await ServiceModel.findByIdAndUpdate(
            req.params.id,
            {
                assignedTo,
                scheduledDate,
                status: 'Assigned',
                notes: notes || service.notes,
                updatedAt: new Date()
            },
            { new: true }
        )
        
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service request not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Service assigned successfully',
            data: service
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Resolve service request
export const resolveService = async (req, res) => {
    try {
        const { description, partsReplaced, timeSpent, resolvedBy } = req.body
        
        const service = await ServiceModel.findByIdAndUpdate(
            req.params.id,
            {
                status: 'Resolved',
                actualDate: new Date(),
                resolution: {
                    description,
                    partsReplaced: partsReplaced || [],
                    timeSpent,
                    resolvedAt: new Date(),
                    resolvedBy
                },
                updatedAt: new Date()
            },
            { new: true }
        )
        
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service request not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Service resolved successfully',
            data: service
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Create AMC contract
export const createAMCContract = async (req, res) => {
    try {
        const { customerId, installationId, contractDetails } = req.body
        
        const amcService = new ServiceModel({
            serviceType: 'AMC',
            customer: {
                customerId,
                name: contractDetails.customerName,
                phone: contractDetails.customerPhone,
                address: contractDetails.customerAddress
            },
            installationId,
            amcDetails: {
                contractNumber: `AMC-${Date.now()}`,
                startDate: contractDetails.startDate,
                endDate: contractDetails.endDate,
                visitFrequency: contractDetails.visitFrequency,
                nextVisitDate: contractDetails.nextVisitDate,
                totalVisits: contractDetails.totalVisits || 4,
                completedVisits: 0
            },
            status: 'Open',
            priority: 'Medium',
            issueDescription: 'Annual Maintenance Contract',
            createdBy: req.user?.id || 'system'
        })

        await amcService.save()
        
        res.status(201).json({
            success: true,
            message: 'AMC contract created successfully',
            data: amcService
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Get service statistics
export const getServiceStatistics = async (req, res) => {
    try {
        const stats = await ServiceModel.aggregate([
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ])

        const typeStats = await ServiceModel.aggregate([
            {
                $group: {
                    _id: '$serviceType',
                    count: { $sum: 1 }
                }
            }
        ])

        const priorityStats = await ServiceModel.aggregate([
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            }
        ])

        const monthlyStats = await ServiceModel.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    resolved: {
                        $sum: {
                            $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0]
                        }
                    },
                    pending: {
                        $sum: {
                            $cond: [{ $in: ['$status', ['Open', 'Assigned', 'In Progress']] }, 1, 0]
                        }
                    }
                }
            }
        ])

        res.status(200).json({
            success: true,
            data: {
                statusWise: stats,
                typeWise: typeStats,
                priorityWise: priorityStats,
                monthly: monthlyStats[0] || { total: 0, resolved: 0, pending: 0 }
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get AMC contracts
export const getAMCContracts = async (req, res) => {
    try {
        const { status = 'active', page = 1, limit = 10 } = req.query
        
        let filter = { serviceType: 'AMC' }
        
        if (status === 'active') {
            filter['amcDetails.endDate'] = { $gte: new Date() }
        } else if (status === 'expired') {
            filter['amcDetails.endDate'] = { $lt: new Date() }
        }

        const contracts = await ServiceModel.find(filter)
            .populate('customer.customerId')
            .populate('installationId')
            .sort({ 'amcDetails.startDate': -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await ServiceModel.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: contracts,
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
