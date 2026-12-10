import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartWithTable from './ChartWithTable'
import { axisTick, color, gridStroke, percentText, periodLabel, tooltipStyle } from './chartTheme'

// People registered and people who came, per week or month.
export default function AttendanceTrendChart({ rows = [], by = 'month', loading, error }) {
  const label = (period) => periodLabel(period, by)

  const tableColumns = [by === 'week' ? 'Week' : 'Month', 'Registered', 'Attended', 'Show rate']
  const tableRows = rows.map((r) => [label(r.period), r.registered, r.attended, percentText(r.attended, r.registered)])

  return (
    <ChartWithTable title="Attendance" columns={tableColumns} rows={tableRows}>
      <ChartCard
        title="Attendance"
        description="People registered and people who came"
        summary="Registrations and attendance over time"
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
            <Bar dataKey="registered" name="Registered" fill={color(0)} />
            <Bar dataKey="attended" name="Attended" fill={color(2)} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </ChartWithTable>
  )
}
