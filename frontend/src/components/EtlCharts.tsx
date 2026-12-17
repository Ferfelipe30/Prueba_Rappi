import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { CsvAnalyticsChart } from '../services/api'

interface EtlChartsProps {
  charts: CsvAnalyticsChart[]
}

const COLORS = ['#2563eb', '#7c3aed', '#0d9488', '#f59e0b', '#e11d48', '#0891b2']

export default function EtlCharts({ charts }: EtlChartsProps) {
  if (charts.length === 0) {
    return (
      <p className="etl-empty">
        No se encontraron columnas con datos suficientes para generar gráficos.
      </p>
    )
  }

  return (
    <div className="etl-chart-grid">
      {charts.map((chart) => (
        <article className="etl-chart-card" key={chart.title}>
          <h4>{chart.title}</h4>
          <div className="etl-chart">
            <ResponsiveContainer width="100%" height="100%">
              {chart.type === 'pie' ? (
                <PieChart>
                  <Pie
                    data={chart.points}
                    dataKey="value"
                    nameKey="label"
                    outerRadius="72%"
                    label
                  >
                    {chart.points.map((point, index) => (
                      <Cell
                        key={`${point.label}-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              ) : chart.type === 'line' ? (
                <LineChart data={chart.points} margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" angle={-25} textAnchor="end" interval="preserveStartEnd" height={48} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              ) : (
                <BarChart data={chart.points} margin={{ top: 8, right: 12, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" angle={-25} textAnchor="end" interval="preserveStartEnd" height={48} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </article>
      ))}
    </div>
  )
}
