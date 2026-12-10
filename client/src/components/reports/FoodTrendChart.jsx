import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartWithTable from './ChartWithTable'
import { axisTick, color, gridStroke, percentText, periodLabel, tooltipStyle } from './chartTheme'

// Portions prepared, booked and eaten per week or month. The gap between prepared and booked is food cooked
// that nobody asked for; the gap between booked and eaten is people who booked but did not come.
export default function FoodTrendChart({ rows = [], by = 'month', loading, error }) {
  const label = (period) => periodLabel(period, by)

  const tableColumns = [by === 'week' ? 'Week' : 'Month', 'Prepared', 'Booked', 'Eaten', 'Not eaten', 'Waste']
  const tableRows = rows.map((r) => [label(r.period), r.prepared, r.booked, r.eaten, r.prepared - r.eaten, percentText(r.prepared - r.eaten, r.prepared)])

  return (
    <ChartWithTable title="Food prepared, booked and eaten" columns={tableColumns} rows={tableRows}>
      <ChartCard
        title="Food prepared, booked and eaten"
        description="Prepared but not booked is food nobody asked for. Booked but not eaten is people who did not come."
        summary="Portions prepared, booked and eaten over time"
        loading={loading}
        error={error}
        empty={!loading && rows.length === 0}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="period" tickFormatter={label} tick={axisTick} minTickGap={24} />
            <YAxis tick={axisTick} width={48} />
            <Tooltip labelFormatter={label} {...tooltipStyle} />
            <Legend />
            <Bar dataKey="prepared" name="Prepared" fill={color(0)} />
            <Bar dataKey="booked" name="Booked" fill={color(1)} />
            <Bar dataKey="eaten" name="Eaten" fill={color(2)} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </ChartWithTable>
  )
}
