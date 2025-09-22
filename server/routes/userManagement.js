import express from 'express'
import { 
    getUsers, 
    getUserById, 
    createUser, 
    updateUser, 
    deleteUser,
    loginUser,
    getRoles,
    createRole,
    updateRole
} from '../controllers/userManagement.js'

const router = express.Router()

// User routes
router.get('/', getUsers)
router.get('/:id', getUserById)
router.post('/', createUser)
router.put('/:id', updateUser)
router.delete('/:id', deleteUser)

// Auth routes
router.post('/login', loginUser)

// Role routes
router.get('/roles/all', getRoles)
router.post('/roles', createRole)
router.put('/roles/:roleId', updateRole)

export default router
