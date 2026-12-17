
import axios from 'axios'

declare global {
  interface ImportMetaEnv {
    readonly VITE_API_URL?: string
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 60000,
})

export interface UploadResponse {
  message: string
  batch_id: number
  filename: string
  total_rows: number
  columns: string[]
}

// Verificar conexión con el backend
export const checkBackend = async () => {
  const response = await api.get('/health')
  return response.data
}

// Enviar archivo CSV al backend
export const uploadCsv = async (file: File): Promise<UploadResponse> => {
  const formData = new FormData()

  formData.append('file', file)

  const response = await api.post<UploadResponse>(
    '/api/upload-csv',
    formData
  )

  return response.data
}

export const sendMessage = async (question: string): Promise<string> => {
  const response = await api.post<{ answer: string }>('/api/chat', { question })
  const answer = response.data?.answer

  if (typeof answer !== 'string' || !answer.trim()) {
    throw new Error('El servidor devolvió una respuesta de chat inválida.')
  }

  return answer
}

export default api
