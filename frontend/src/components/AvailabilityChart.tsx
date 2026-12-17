
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const data = [
  { day: "01 Nov", availability: 94 },
  { day: "05 Nov", availability: 91 },
  { day: "10 Nov", availability: 96 },
  { day: "15 Nov", availability: 89 },
  { day: "20 Nov", availability: 93 },
  { day: "25 Nov", availability: 97 },
  { day: "30 Nov", availability: 95 },
];

export default function AvailabilityChart() {
  return (
    <div className="chart-card">
      <div className="section-header">
        <div>
          <h3>Evolución de disponibilidad</h3>
          <p>Comportamiento histórico de las tiendas</p>
        </div>
        <span className="chart-badge">Último mes</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />

            <XAxis
              dataKey="day"
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />

            <YAxis
              domain={[0, 100]}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit="%"
            />

            <Tooltip
              formatter={(value) => [`${value}%`, "Disponibilidad"]}
            />

            <Line
              type="monotone"
              dataKey="availability"
              stroke="#2563eb"
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}