import express from 'express'
import { 
    getInstallations, 
    getInstallationById, 
    createInstallation, 
    updateInstallation,
    updateInstallationProgress,
    addQualityCheck,
    generateCompletionCertificate,
    getInstallationStatistics
} from '../controllers/installations.js'

const router = express.Router()

router.get('/', getInstallations)
router.get('/statistics', getInstallationStatistics)
router.get('/:id', getInstallationById)
router.post('/', createInstallation)
router.put('/:id', updateInstallation)
router.patch('/:id/progress', updateInstallationProgress)
router.post('/:id/quality-check', addQualityCheck)
router.post('/:id/completion-certificate', generateCompletionCertificate)

export default router
