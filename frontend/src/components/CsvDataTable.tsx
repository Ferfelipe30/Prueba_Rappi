import { useEffect, useState } from 'react'
import axios from 'axios'
import { ChevronLeft, ChevronRight, Upload } from 'lucide-react'

import {
  getCsvImports,
  getCsvRecords,
  type CsvImport,
  type CsvRecord,
} from '../services/api'

const PAGE_SIZE = 50

interface CsvDataTableProps {
  onUpload: () => void
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail || fallback
  }

  return fallback
}

export default function CsvDataTable({ onUpload }: CsvDataTableProps) {
  const [imports, setImports] = useState<CsvImport[]>([])
  const [batchId, setBatchId] = useState('')
  const [records, setRecords] = useState<CsvRecord[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loadingImports, setLoadingImports] = useState(true)
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    getCsvImports()
      .then((result) => {
        if (!cancelled) {
          setImports(result)
          setBatchId(result[0] ? String(result[0].id) : '')
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setError(getErrorMessage(requestError, 'No fue posible cargar los archivos CSV.'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingImports(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!batchId) {
      setRecords([])
      setTotal(0)
      return
    }

    let cancelled = false
    setLoadingRecords(true)
    setError('')

    getCsvRecords(Number(batchId), PAGE_SIZE, page * PAGE_SIZE)
      .then((result) => {
        if (!cancelled) {
          setRecords(result.records)
          setTotal(result.total)
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setRecords([])
          setTotal(0)
          setError(getErrorMessage(requestError, 'No fue posible cargar los registros del archivo.'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRecords(false)
      })

    return () => {
      cancelled = true
    }
  }, [batchId, page])

  const columns = records.length > 0 ? Object.keys(records[0].data) : []
  const pageCount = Math.ceil(total / PAGE_SIZE)

  return (
    <section className="csv-data-page">
      <div className="csv-data-heading">
        <div>
          <h2>Archivos CSV guardados</h2>
          <p>Selecciona una importación para consultar sus registros.</p>
        </div>
        <button className="csv-upload-link" onClick={onUpload}>
          <Upload size={17} />
          Cargar archivo CSV
        </button>
      </div>

      <div className="table-card csv-records-card">
        <div className="csv-table-toolbar">
          <label htmlFor="csv-import-select">Archivo importado</label>
          <select
            id="csv-import-select"
            value={batchId}
            disabled={loadingImports || imports.length === 0}
            onChange={(event) => {
              setBatchId(event.target.value)
              setPage(0)
            }}
          >
            {imports.length === 0 && <option value="">Sin archivos importados</option>}
            {imports.map((file) => (
              <option key={file.id} value={file.id}>
                {file.filename} ({file.total_rows} registros)
              </option>
            ))}
          </select>
        </div>

        {error && <p className="csv-table-error" role="alert">{error}</p>}

        {loadingImports || loadingRecords ? (
          <p className="csv-table-message">Cargando registros...</p>
        ) : !error && imports.length === 0 ? (
          <p className="csv-table-message">Todavía no hay archivos CSV guardados.</p>
        ) : !error && records.length === 0 ? (
          <p className="csv-table-message">Este archivo no contiene registros para mostrar.</p>
        ) : !error ? (
          <>
            <div className="table-wrapper">
              <table className="csv-records-table">
                <thead>
                  <tr>
                    <th>#</th>
                    {columns.map((column) => <th key={column}>{column}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {records.map((record, index) => (
                    <tr key={record.id}>
                      <td>{page * PAGE_SIZE + index + 1}</td>
                      {columns.map((column) => (
                        <td key={column}>{record.data[column] ?? '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="csv-table-pagination">
              <span>
                {total} registros · Página {page + 1} de {pageCount}
              </span>
              <div>
                <button
                  aria-label="Página anterior"
                  disabled={page === 0 || loadingRecords}
                  onClick={() => setPage((current) => current - 1)}
                >
                  <ChevronLeft size={17} />
                  Anterior
                </button>
                <button
                  aria-label="Página siguiente"
                  disabled={page + 1 >= pageCount || loadingRecords}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Siguiente
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  )
}
