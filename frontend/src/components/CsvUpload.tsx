
import { useState } from 'react'
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  X
} from 'lucide-react'

import { uploadCsv } from '../services/api'

interface CsvUploadProps {
  onUploaded: () => void
}

export default function CsvUpload({ onUploaded }: CsvUploadProps) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const selectFile = (selectedFile?: File) => {
    setMessage('')
    setError('')

    if (!selectedFile) return

    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Solo se permiten archivos CSV.')
      setFile(null)
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('El archivo no puede superar los 10 MB.')
      setFile(null)
      return
    }

    setFile(selectedFile)
  }

  const handleUpload = async () => {
    if (!file) {
      setError('Selecciona un archivo CSV.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setMessage('')

      const result = await uploadCsv(file)

      setMessage(
        `${result.message} Se importaron ${result.total_rows} registros y se analizaron ${result.etl.column_count} columnas.`
      )

      setFile(null)
      onUploaded()

    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'No fue posible conectar con el backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-page">

      <div className="upload-header">
        <h1>Cargar archivos CSV</h1>
        <p>
          Importa información de disponibilidad de las tiendas.
        </p>
      </div>

      <div className="upload-card">

        <div className="upload-icon">
          <FileSpreadsheet size={38} />
        </div>

        <h2>Importar archivo CSV</h2>

        <p>
          Selecciona o arrastra un archivo desde tu computador.
        </p>

        <label
          className={`drop-zone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            selectFile(e.dataTransfer.files[0])
          }}
        >
          <Upload size={32} />

          <strong>Arrastra tu archivo aquí</strong>
          <span>o haz clic para buscarlo</span>

          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              selectFile(e.target.files?.[0])
              e.currentTarget.value = ''
            }}
          />
        </label>

        <p className="file-help">
          Formato CSV · Máximo 10 MB
        </p>

        {file && (
          <div className="selected-file">
            <FileSpreadsheet size={24} />

            <div className="file-info">
              <strong>{file.name}</strong>
              <span>
                {(file.size / 1024).toFixed(2)} KB
              </span>
            </div>

            <button
              className="remove-file"
              onClick={() => setFile(null)}
              disabled={loading}
              aria-label="Eliminar archivo"
            >
              <X size={20} />
            </button>
          </div>
        )}

        {message && (
          <div className="upload-success">
            <CheckCircle size={20} />
            {message}
          </div>
        )}

        {error && (
          <div className="upload-error">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        <button
          className="upload-button"
          onClick={handleUpload}
          disabled={!file || loading}
        >
          {loading ? 'Importando archivo...' : 'Cargar a Supabase'}
        </button>

      </div>
    </div>
  )
}
