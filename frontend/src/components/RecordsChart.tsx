import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts'

interface Props {
  data: {
    label: string
    total: number
  }[]
}

export default function RecordsChart({ data }: Props) {

  return (
    <div className="bg-white p-5 rounded-xl shadow">

      <h2 className="text-lg font-bold mb-5">
        Registros por periodo
      </h2>

      <div className="h-72">

        <ResponsiveContainer width="100%" height="100%">

          <BarChart data={data}>

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="label" />

            <YAxis />

            <Tooltip />

            <Bar dataKey="total" fill="#2563eb" />

          </BarChart>

        </ResponsiveContainer>

      </div>

    </div>
  )
}