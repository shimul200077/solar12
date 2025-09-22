import User from '../models/userModel.js'
import UserRoleModel from '../models/UserRoleModel.js'
import jwt from 'jsonwebtoken'

// Get all users
export const getUsers = async (req, res) => {
    try {
        const { role, isActive = 'all', page = 1, limit = 10 } = req.query
        
        let filter = {}
        if (role) filter.role = role
        if (isActive !== 'all') filter.isActive = isActive === 'true'

        const users = await User.find(filter)
            .populate('role', 'name permissions')
            .select('-password')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const total = await User.countDocuments(filter)

        res.status(200).json({
            success: true,
            data: users,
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

// Get user by ID
export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .populate('role')
            .select('-password')

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }
        res.status(200).json({ success: true, data: user })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create new user
export const createUser = async (req, res) => {
    try {
        const { name, email, password, role, phone, department } = req.body

        // Check if user already exists
        const existingUser = await User.findOne({ email })
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            })
        }

        // Verify role exists
        const userRole = await UserRoleModel.findById(role)
        if (!userRole) {
            return res.status(400).json({
                success: false,
                message: 'Invalid role specified'
            })
        }

        const userData = {
            name,
            email,
            password,
            role,
            phone,
            department,
            createdBy: req.user?.id || 'system'
        }

        const user = new User(userData)
        await user.save()

        // Return user without password
        const userResponse = await User.findById(user._id)
            .populate('role', 'name')
            .select('-password')
        
        res.status(201).json({
            success: true,
            message: 'User created successfully',
            data: userResponse
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update user
export const updateUser = async (req, res) => {
    try {
        const { password, ...updateData } = req.body
        
        // If password is being updated, it will be hashed by the pre-save middleware
        if (password) {
            updateData.password = password
        }
        
        updateData.updatedAt = new Date()

        const user = await User.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        ).populate('role', 'name').select('-password')
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'User updated successfully',
            data: user
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Delete user (soft delete)
export const deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive: false, updatedAt: new Date() },
            { new: true }
        ).select('-password')
        
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'User deactivated successfully'
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Login user
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body

        // Find user and populate role
        const user = await User.findOne({ email, isActive: true })
            .populate('role')

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password)
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Update last login
        user.lastLogin = new Date()
        await user.save()

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: user._id, 
                email: user.email, 
                role: user.role._id,
                permissions: user.role.permissions 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        )

        // Return user data without password
        const userResponse = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            department: user.department,
            lastLogin: user.lastLogin
        }

        res.status(200).json({
            success: true,
            message: 'Login successful',
            data: {
                user: userResponse,
                token
            }
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Get all roles
export const getRoles = async (req, res) => {
    try {
        const roles = await UserRoleModel.find({ isActive: true })
            .sort({ name: 1 })

        res.status(200).json({
            success: true,
            data: roles
        })
    } catch (error) {
        res.status(500).json({ success: false, message: error.message })
    }
}

// Create role
export const createRole = async (req, res) => {
    try {
        const role = new UserRoleModel(req.body)
        await role.save()
        
        res.status(201).json({
            success: true,
            message: 'Role created successfully',
            data: role
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Update role
export const updateRole = async (req, res) => {
    try {
        const role = await UserRoleModel.findByIdAndUpdate(
            req.params.roleId,
            { ...req.body, updatedAt: new Date() },
            { new: true, runValidators: true }
        )
        
        if (!role) {
            return res.status(404).json({ success: false, message: 'Role not found' })
        }
        
        res.status(200).json({
            success: true,
            message: 'Role updated successfully',
            data: role
        })
    } catch (error) {
        res.status(400).json({ success: false, message: error.message })
    }
}

// Initialize default roles
export const initializeDefaultRoles = async () => {
    try {
        const existingRoles = await UserRoleModel.countDocuments()
        if (existingRoles > 0) return

        const defaultRoles = [
            {
                name: 'Admin',
                description: 'Full system access',
                permissions: {
                    dashboard: { view: true, export: true },
                    customers: { view: true, create: true, edit: true, delete: true },
                    products: { view: true, create: true, edit: true, delete: true },
                    quotations: { view: true, create: true, edit: true, send: true, approve: true },
                    orders: { view: true, create: true, edit: true, updateStatus: true },
                    invoices: { view: true, create: true, edit: true, send: true },
                    payments: { view: true, record: true, edit: true },
                    installations: { view: true, schedule: true, updateProgress: true, complete: true },
                    services: { view: true, create: true, assign: true, resolve: true },
                    siteSurveys: { view: true, create: true, edit: true, generateQuotation: true },
                    expenses: { view: true, create: true, approve: true },
                    reports: { view: true, export: true },
                    settings: { view: true, edit: true },
                    users: { view: true, create: true, edit: true, delete: true }
                }
            },
            {
                name: 'Manager',
                description: 'Management level access',
                permissions: {
                    dashboard: { view: true, export: true },
                    customers: { view: true, create: true, edit: true, delete: false },
                    products: { view: true, create: true, edit: true, delete: false },
                    quotations: { view: true, create: true, edit: true, send: true, approve: true },
                    orders: { view: true, create: true, edit: true, updateStatus: true },
                    invoices: { view: true, create: true, edit: true, send: true },
                    payments: { view: true, record: true, edit: true },
                    installations: { view: true, schedule: true, updateProgress: true, complete: true },
                    services: { view: true, create: true, assign: true, resolve: true },
                    siteSurveys: { view: true, create: true, edit: true, generateQuotation: true },
                    expenses: { view: true, create: true, approve: true },
                    reports: { view: true, export: true },
                    settings: { view: true, edit: false },
                    users: { view: true, create: false, edit: false, delete: false }
                }
            },
            {
                name: 'Accountant',
                description: 'Financial operations access',
                permissions: {
                    dashboard: { view: true, export: false },
                    customers: { view: true, create: false, edit: false, delete: false },
                    products: { view: true, create: false, edit: false, delete: false },
                    quotations: { view: true, create: true, edit: true, send: true, approve: false },
                    orders: { view: true, create: false, edit: false, updateStatus: false },
                    invoices: { view: true, create: true, edit: true, send: true },
                    payments: { view: true, record: true, edit: true },
                    installations: { view: true, schedule: false, updateProgress: false, complete: false },
                    services: { view: true, create: false, assign: false, resolve: false },
                    siteSurveys: { view: true, create: false, edit: false, generateQuotation: false },
                    expenses: { view: true, create: true, approve: false },
                    reports: { view: true, export: true },
                    settings: { view: false, edit: false },
                    users: { view: false, create: false, edit: false, delete: false }
                }
            },
            {
                name: 'Technician',
                description: 'Installation and service access',
                permissions: {
                    dashboard: { view: true, export: false },
                    customers: { view: true, create: false, edit: false, delete: false },
                    products: { view: true, create: false, edit: false, delete: false },
                    quotations: { view: true, create: false, edit: false, send: false, approve: false },
                    orders: { view: true, create: false, edit: false, updateStatus: true },
                    invoices: { view: true, create: false, edit: false, send: false },
                    payments: { view: true, record: false, edit: false },
                    installations: { view: true, schedule: false, updateProgress: true, complete: true },
                    services: { view: true, create: true, assign: false, resolve: true },
                    siteSurveys: { view: true, create: true, edit: true, generateQuotation: false },
                    expenses: { view: false, create: true, approve: false },
                    reports: { view: false, export: false },
                    settings: { view: false, edit: false },
                    users: { view: false, create: false, edit: false, delete: false }
                }
            }
        ]

        await UserRoleModel.insertMany(defaultRoles)
        console.log('Default roles initialized successfully')
    } catch (error) {
        console.error('Error initializing default roles:', error)
    }
}
