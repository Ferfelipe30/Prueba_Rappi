
import { useState } from 'react'
import axios from 'axios'
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  X
} from 'lucide-react'

export default function CsvUpload() {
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

  const uploadFile = async () => {
    if (!file) {
      setError('Selecciona un archivo CSV primero.')
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    try {
      setLoading(true)
      setError('')
      setMessage('')

      const response = await axios.post(
        'http://localhost:8000/api/upload-csv',
        formData
      )

      setMessage(
        response.data.message || 'Archivo cargado correctamente.'
      )

      setFile(null)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          'No fue posible cargar el archivo.'
        )
      } else {
        setError('Ocurrió un error inesperado.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div>
          <h1>Cargar archivos CSV</h1>
          <p>
            Importa archivos para actualizar la información
            de disponibilidad de las tiendas.
          </p>
        </div>
      </div>

      <div className="upload-card">
        <div className="upload-icon">
          <FileSpreadsheet size={38} />
        </div>

        <h2>Importar archivo CSV</h2>

        <p>
          Selecciona o arrastra un archivo CSV desde tu computador.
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
            onChange={(e) => selectFile(e.target.files?.[0])}
          />
        </label>

        <p className="file-help">
          Formato permitido: CSV · Tamaño máximo: 10 MB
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
              aria-label="Quitar archivo"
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
          onClick={uploadFile}
          disabled={!file || loading}
        >
          {loading ? 'Cargando archivo...' : 'Cargar a la base de datos'}
        </button>
      </div>
    </div>
  )
}
