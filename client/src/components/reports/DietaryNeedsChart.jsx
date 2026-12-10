import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartWithTable from './ChartWithTable'
import { axisTick, color, gridStroke, tooltipStyle } from './chartTheme'

// The share of registrations with each dietary requirement. People can have more than one, so the shares do not
// add up to 100%.
export default function DietaryNeedsChart({ rows = [], loading, error }) {
  const tableColumns = ['Requirement', 'Registrations', 'Share of registrations']
  const tableRows = rows.map((r) => [r.requirement, r.registered, r.share == null ? '-' : `${r.share}%`])

  return (
    <ChartWithTable title="Dietary needs" columns={tableColumns} rows={tableRows}>
      <ChartCard
        title="Dietary needs"
        description="Share of registrations with each requirement. People can have more than one."
        summary="Share of registrations with each dietary requirement"
        loading={loading}
        error={error}
        empty={!loading && rows.length === 0}
        height={Math.max(220, rows.length * 30 + 60)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={axisTick} tickFormatter={(v) => `${v}%`} />
            <YAxis type="category" dataKey="requirement" tick={axisTick} width={120} />
            <Tooltip formatter={(v) => `${v}%`} {...tooltipStyle} />
            <Bar dataKey="share" name="Share of registrations" fill={color(3)} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </ChartWithTable>
  )
}
