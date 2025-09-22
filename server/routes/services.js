import express from 'express'
import { 
    getServices, 
    getServiceById, 
    createService, 
    updateService,
    assignService,
    resolveService,
    createAMCContract,
    getServiceStatistics,
    getAMCContracts
} from '../controllers/services.js'

const router = express.Router()

router.get('/', getServices)
router.get('/statistics', getServiceStatistics)
router.get('/amc-contracts', getAMCContracts)
router.get('/:id', getServiceById)
router.post('/', createService)
router.post('/amc-contract', createAMCContract)
router.put('/:id', updateService)
router.patch('/:id/assign', assignService)
router.patch('/:id/resolve', resolveService)

export default router
