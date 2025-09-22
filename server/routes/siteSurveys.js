import express from 'express'
import { 
    getSiteSurveys, 
    getSiteSurveyById, 
    createSiteSurvey, 
    updateSiteSurvey,
    generateQuotationFromSurvey,
    uploadSurveyImages,
    getSurveyStatistics
} from '../controllers/siteSurveys.js'

const router = express.Router()

router.get('/', getSiteSurveys)
router.get('/statistics', getSurveyStatistics)
router.get('/:id', getSiteSurveyById)
router.post('/', createSiteSurvey)
router.put('/:id', updateSiteSurvey)
router.post('/:id/generate-quotation', generateQuotationFromSurvey)
router.post('/:id/upload-images', uploadSurveyImages)

export default router
