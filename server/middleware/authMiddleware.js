import jwt from 'jsonwebtoken'
import User from '../models/userModel.js'
import UserRoleModel from '../models/UserRoleModel.js'

// Verify JWT token
export const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization']
        const token = authHeader && authHeader.split(' ')[1] // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access token required'
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key')
        
        // Get user with role information
        const user = await User.findById(decoded.id)
            .populate('role')
            .select('-password')

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or inactive user'
            })
        }

        req.user = user
        next()
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Invalid or expired token'
        })
    }
}

// Check specific permission
export const checkPermission = (module, action) => {
    return (req, res, next) => {
        try {
            if (!req.user || !req.user.role) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied - no role assigned'
                })
            }

            const permissions = req.user.role.permissions
            
            if (!permissions[module] || !permissions[module][action]) {
                return res.status(403).json({
                    success: false,
                    message: `Access denied - insufficient permissions for ${module}.${action}`
                })
            }

            next()
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: 'Error checking permissions'
            })
        }
    }
}

// Check if user is admin
export const requireAdmin = (req, res, next) => {
    try {
        if (!req.user || !req.user.role || req.user.role.name !== 'Admin') {
            return res.status(403).json({
                success: false,
                message: 'Admin access required'
            })
        }
        next()
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Error checking admin status'
        })
    }
}

// Optional authentication (for public endpoints that can benefit from user context)
export const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization']
        const token = authHeader && authHeader.split(' ')[1]

        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key')
            const user = await User.findById(decoded.id)
                .populate('role')
                .select('-password')

            if (user && user.isActive) {
                req.user = user
            }
        }
        
        next()
    } catch (error) {
        // Continue without authentication for optional auth
        next()
    }
}
