import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  CalendarDays,
  Database,
  FileSpreadsheet,
  ListChecks,
  Search,
  MessageSquare,
  Upload,
} from 'lucide-react'

import RecordsChart from './RecordsChart'
import EtlCharts from './EtlCharts'
import StatCard from './StatCard'
import {
  getCsvAnalytics,
  getCsvImports,
  getCsvRecords,
  getDashboardSummary,
  type CsvImport,
  type CsvRecord,
  type CsvAnalytics,
  type DashboardSummary,
} from '../services/api'

const PREVIEW_SIZE = 8
const CHART_IMPORTS = 6

interface DashboardData {
  summary: DashboardSummary
  imports: CsvImport[]
}

interface DashboardProps {
  refreshKey: number
  onNavigate: (section: string) => void
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail || 'No fue posible actualizar los datos del dashboard.'
  }

  return 'No fue posible actualizar los datos del dashboard.'
}

function formatDate(value: string | null): string {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function Dashboard({ refreshKey, onNavigate }: DashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null)
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null)
  const [analytics, setAnalytics] = useState<CsvAnalytics | null>(null)
  const [previewRecords, setPreviewRecords] = useState<CsvRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [error, setError] = useState('')
  const [analyticsError, setAnalyticsError] = useState('')

  useEffect(() => {
    let cancelled = false

    setLoading(true)
    setError('')

    Promise.all([getDashboardSummary(), getCsvImports()])
      .then(([summary, imports]) => {
        if (!cancelled) {
          setData({ summary, imports })
          setSelectedBatchId(imports[0]?.id ?? null)
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  useEffect(() => {
    if (selectedBatchId === null) {
      setAnalytics(null)
      setPreviewRecords([])
      setAnalyticsError('')
      return
    }

    let cancelled = false
    setAnalyticsLoading(true)
    setAnalyticsError('')

    Promise.all([
      getCsvAnalytics(selectedBatchId),
      getCsvRecords(selectedBatchId, PREVIEW_SIZE, 0),
    ])
      .then(([result, records]) => {
        if (!cancelled) {
          setAnalytics(result.analytics)
          setPreviewRecords(records.records)
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setAnalyticsError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setAnalyticsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [selectedBatchId, refreshKey])

  const latestImport = data?.imports[0]
  const selectedImport = data?.imports.find((file) => file.id === selectedBatchId)
  const columns = previewRecords[0]
    ? Object.keys(previewRecords[0].data)
    : []
  const chartData = (data?.imports ?? [])
    .slice(0, CHART_IMPORTS)
    .reverse()
    .map((file) => ({ label: file.filename, total: file.total_rows }))

  return (
    <div className="dashboard-page">
      <div className="welcome">
        <div>
          <h2>Resumen de archivos CSV</h2>
          <p>Indicadores actualizados desde los datos guardados en Supabase.</p>
        </div>
        <div className="filter-date">
          <CalendarDays size={17} />
          {loading || analyticsLoading ? 'Actualizando...' : 'Datos procesados'}
        </div>
      </div>

      {error && <p className="dashboard-error" role="alert">{error}</p>}
      {analyticsError && <p className="dashboard-error" role="alert">{analyticsError}</p>}

      <section className="stats-grid">
        <StatCard
          title="Archivos importados"
          value={data ? String(data.summary.total_imports) : '—'}
          description="CSV guardados en la base de datos"
          icon={FileSpreadsheet}
          color="#dbeafe"
        />
        <StatCard
          title="Registros guardados"
          value={data ? data.summary.total_rows.toLocaleString('es-CO') : '—'}
          description="Filas importadas en total"
          icon={Database}
          color="#dcfce7"
        />
        <StatCard
          title="Último archivo"
          value={latestImport?.filename ?? '—'}
          description={latestImport ? `${latestImport.total_rows.toLocaleString('es-CO')} registros` : 'Sin archivos importados'}
          icon={ListChecks}
          color="#d1fae5"
        />
        <StatCard
          title="Última carga"
          value={formatDate(data?.summary.last_import ?? null)}
          description="Fecha de la importación más reciente"
          icon={CalendarDays}
          color="#fef3c7"
        />
      </section>

      <section className="dashboard-grid">
        {chartData.length > 0 ? (
          <RecordsChart data={chartData} />
        ) : (
          <div className="chart-card csv-dashboard-empty">
            <h3>Registros por archivo</h3>
            <p>El gráfico aparecerá cuando cargues tu primer archivo CSV.</p>
          </div>
        )}

        <div className="insight-card">
          <h3>Última importación</h3>
          <p>Información del archivo más reciente</p>
          <div className="insight-item">
            <span>Archivo</span>
            <strong>{latestImport?.filename ?? 'Sin archivos'}</strong>
          </div>
          <div className="insight-item">
            <span>Registros</span>
            <strong>{latestImport?.total_rows.toLocaleString('es-CO') ?? '—'}</strong>
          </div>
          <div className="insight-item">
            <span>Fecha</span>
            <strong>{formatDate(latestImport?.created_at ?? null)}</strong>
          </div>
          <div className="insight-footer">
            <Database size={18} />
            Las métricas se recalculan al importar un archivo nuevo.
          </div>
        </div>
      </section>

      <section className="etl-dashboard-section">
        <div className="section-header etl-section-heading">
          <div>
            <h3>ETL y análisis del archivo</h3>
            <p>Tipos de datos, calidad y gráficos calculados desde las filas importadas.</p>
          </div>
          {data?.imports.length ? (
            <label className="etl-file-selector">
              <span>Archivo a analizar</span>
              <select
                value={selectedBatchId ?? ''}
                onChange={(event) => setSelectedBatchId(Number(event.target.value))}
              >
                {data.imports.map((file) => (
                  <option key={file.id} value={file.id}>{file.filename}</option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        {analyticsLoading ? (
          <p className="etl-empty">Transformando los datos del archivo...</p>
        ) : analytics ? (
          <>
            <div className="etl-kpi-grid">
              <div><span>Filas procesadas</span><strong>{analytics.row_count.toLocaleString('es-CO')}</strong></div>
              <div><span>Columnas detectadas</span><strong>{analytics.column_count.toLocaleString('es-CO')}</strong></div>
              <div><span>Celdas vacías</span><strong>{analytics.missing_cells.toLocaleString('es-CO')}</strong></div>
              <div><span>Filas duplicadas</span><strong>{analytics.duplicate_rows.toLocaleString('es-CO')}</strong></div>
            </div>

            <EtlCharts charts={analytics.charts} />

            <div className="table-card etl-columns-card">
              <div className="section-header">
                <div>
                  <h3>Perfil de columnas</h3>
                  <p>{selectedImport?.filename} · tipos inferidos y métricas</p>
                </div>
              </div>
              <div className="table-wrapper">
                <table className="etl-columns-table">
                  <thead>
                    <tr>
                      <th>Columna</th>
                      <th>Tipo</th>
                      <th>Con datos</th>
                      <th>Vacíos</th>
                      <th>Valores únicos</th>
                      <th>Resumen numérico</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.columns.map((column) => (
                      <tr key={column.name}>
                        <td><strong>{column.name}</strong></td>
                        <td>{column.type}</td>
                        <td>{column.non_empty.toLocaleString('es-CO')}</td>
                        <td>{column.missing.toLocaleString('es-CO')}</td>
                        <td>{column.unique.toLocaleString('es-CO')}</td>
                        <td>
                          {column.average === undefined
                            ? column.earliest && column.latest
                              ? `${column.earliest} – ${column.latest}`
                              : '—'
                            : `Prom. ${column.average.toLocaleString('es-CO', { maximumFractionDigits: 2 })} · Mín. ${column.minimum?.toLocaleString('es-CO')} · Máx. ${column.maximum?.toLocaleString('es-CO')}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <p className="etl-empty">
            {data?.imports.length ? 'No hay análisis disponible para este archivo.' : 'Carga un CSV para transformar sus datos y generar gráficos.'}
          </p>
        )}
      </section>

      <section className="table-card dashboard-records-card">
        <div className="section-header">
          <div>
            <h3>Vista previa del archivo seleccionado</h3>
            <p>
              {selectedImport
                ? `${selectedImport.filename} · primeros ${Math.min(PREVIEW_SIZE, selectedImport.total_rows)} registros`
                : 'No hay registros para mostrar'}
            </p>
          </div>
        </div>

        {previewRecords.length ? (
          <div className="table-wrapper">
            <table className="dashboard-records-table">
              <thead>
                <tr>
                  <th>#</th>
                  {columns.map((column) => <th key={column}>{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {previewRecords.map((record, index) => (
                  <tr key={record.id}>
                    <td>{index + 1}</td>
                    {columns.map((column) => (
                      <td key={column}>{record.data[column] ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="csv-table-message">
            {analyticsLoading ? 'Cargando datos...' : 'Carga un CSV para ver sus registros aquí.'}
          </p>
        )}
      </section>

      <div className="quick-chat">
        <div>
          <h3>¿Qué quieres hacer ahora?</h3>
          <p>Consulta los registros importados o carga un nuevo archivo.</p>
        </div>
        <button onClick={() => onNavigate('csv-data')}>
          <Search size={17} />
          Ver todos los datos
        </button>
        <button onClick={() => onNavigate('chatbot')}>
          <MessageSquare size={17} />
          Consultar asistente
        </button>
        <button onClick={() => onNavigate('upload')}>
          <Upload size={18} />
          Cargar archivos CSV
        </button>
      </div>
    </div>
  )
}
