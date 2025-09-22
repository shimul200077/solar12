import axios from 'axios'

const DEFAULT_API = process.env.REACT_APP_API || 'http://localhost:5000'
const api = axios.create({ baseURL: DEFAULT_API })

api.interceptors.request.use((req) => {
  const raw = localStorage.getItem('profile')
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed?.token) {
        req.headers.authorization = `Bearer ${parsed.token}`
      }
    } catch (_) {
      // ignore parse errors
    }
  }
  return req
})

export default api


