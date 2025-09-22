import { createQuotation, fetchQuotations, fetchQuotation, updateQuotation, deleteQuotation, sendQuotationEmail } from '../api/index.js'

// Action Types
export const CREATE_QUOTATION = 'CREATE_QUOTATION'
export const FETCH_QUOTATIONS = 'FETCH_QUOTATIONS'
export const FETCH_QUOTATION = 'FETCH_QUOTATION'
export const UPDATE_QUOTATION = 'UPDATE_QUOTATION'
export const DELETE_QUOTATION = 'DELETE_QUOTATION'
export const START_LOADING = 'START_LOADING'
export const END_LOADING = 'END_LOADING'

// Action Creators
export const getQuotations = () => async (dispatch) => {
    try {
        dispatch({ type: START_LOADING })
        const { data } = await fetchQuotations()
        dispatch({ type: FETCH_QUOTATIONS, payload: data })
        dispatch({ type: END_LOADING })
    } catch (error) {
        console.error('Error fetching quotations:', error)
        dispatch({ type: END_LOADING })
    }
}

export const getQuotation = (id) => async (dispatch) => {
    try {
        dispatch({ type: START_LOADING })
        const { data } = await fetchQuotation(id)
        dispatch({ type: FETCH_QUOTATION, payload: data })
        dispatch({ type: END_LOADING })
    } catch (error) {
        console.error('Error fetching quotation:', error)
        dispatch({ type: END_LOADING })
    }
}

export const createQuotationAction = (quotationData, navigate) => async (dispatch) => {
    try {
        dispatch({ type: START_LOADING })
        const { data } = await createQuotation(quotationData)
        dispatch({ type: CREATE_QUOTATION, payload: data })
        dispatch({ type: END_LOADING })
        
        // Navigate to quotations list after successful creation
        if (navigate) {
            navigate('/quotations')
        }
        
        return { success: true, data: data }
    } catch (error) {
        console.error('Error creating quotation:', error)
        dispatch({ type: END_LOADING })
        return { success: false, error: error.response?.data?.message || error.message }
    }
}

export const updateQuotationAction = (id, quotationData) => async (dispatch) => {
    try {
        dispatch({ type: START_LOADING })
        const { data } = await updateQuotation(id, quotationData)
        dispatch({ type: UPDATE_QUOTATION, payload: data })
        dispatch({ type: END_LOADING })
        return { success: true, data: data }
    } catch (error) {
        console.error('Error updating quotation:', error)
        dispatch({ type: END_LOADING })
        return { success: false, error: error.response?.data?.message || error.message }
    }
}

export const deleteQuotationAction = (id) => async (dispatch) => {
    try {
        await deleteQuotation(id)
        dispatch({ type: DELETE_QUOTATION, payload: id })
        return { success: true }
    } catch (error) {
        console.error('Error deleting quotation:', error)
        return { success: false, error: error.response?.data?.message || error.message }
    }
}

export const sendQuotationEmailAction = (id, emailData) => async (dispatch) => {
    try {
        await sendQuotationEmail(id, emailData)
        return { success: true }
    } catch (error) {
        console.error('Error sending quotation email:', error)
        return { success: false, error: error.response?.data?.message || error.message }
    }
}
