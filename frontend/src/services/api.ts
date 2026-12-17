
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
  etl: {
    column_count: number
    missing_cells: number
    duplicate_rows: number
  }
}

export interface CsvAnalyticsColumn {
  name: string
  type: 'number' | 'date' | 'category' | 'boolean' | 'empty'
  non_empty: number
  missing: number
  unique: number
  average?: number
  minimum?: number
  maximum?: number
  earliest?: string
  latest?: string
}

export interface CsvAnalyticsChart {
  title: string
  type: 'bar' | 'pie' | 'line'
  points: {
    label: string
    value: number
  }[]
}

export interface CsvAnalytics {
  etl_version: number
  row_count: number
  column_count: number
  missing_cells: number
  duplicate_rows: number
  columns: CsvAnalyticsColumn[]
  charts: CsvAnalyticsChart[]
}

export interface CsvAnalyticsResponse {
  batch_id: number
  filename: string
  total_rows: number
  created_at: string
  analytics: CsvAnalytics
}

export interface CsvImport {
  id: number
  filename: string
  total_rows: number
  status: string
  created_at: string
}

export interface CsvRecord {
  id: number
  batch_id: number
  data: Record<string, string | null>
}

export interface CsvRecordsResponse {
  total: number
  records: CsvRecord[]
}

export interface DashboardSummary {
  total_imports: number
  total_rows: number
  last_import: string | null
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

export const getCsvImports = async (): Promise<CsvImport[]> => {
  const response = await api.get<{ imports: CsvImport[] }>('/api/imports')
  return response.data.imports
}

export const getDashboardSummary = async (): Promise<DashboardSummary> => {
  const response = await api.get<DashboardSummary>('/api/summary')
  return response.data
}

export const getCsvRecords = async (
  batchId: number,
  limit: number,
  offset: number
): Promise<CsvRecordsResponse> => {
  const response = await api.get<CsvRecordsResponse>('/api/records', {
    params: { batch_id: batchId, limit, offset },
  })
  return response.data
}

export const getCsvAnalytics = async (
  batchId: number
): Promise<CsvAnalyticsResponse> => {
  const response = await api.get<CsvAnalyticsResponse>('/api/analytics', {
    params: { batch_id: batchId },
  })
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
