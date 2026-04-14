import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:8000' })

export const uploadDocument = (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/documents/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
  })
}

export const listDocuments = () => api.get('/documents/')
export const deleteDocument = (id) => api.delete(`/documents/${id}`)
export const sendChat = (question, session_id) => api.post('/chat/', { question, session_id })
export const getChatHistory = (session_id) => api.get(`/chat/history/${session_id}`)
export const clearHistory = (session_id) => api.delete(`/chat/history/${session_id}`)
