import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartWithTable from './ChartWithTable'
import { axisTick, color, gridStroke, percentText, tooltipStyle } from './chartTheme'

// Portions prepared but not eaten, for each dish, most first: which dishes are cooked in excess.
export default function WasteByMealChart({ rows = [], loading, error }) {
  const tableColumns = ['Dish', 'Prepared', 'Booked', 'Eaten', 'Not eaten', 'Waste']
  const tableRows = rows.map((r) => [r.meal, r.prepared, r.booked, r.eaten, r.unused, percentText(r.unused, r.prepared)])

  return (
    <ChartWithTable title="Waste by dish" columns={tableColumns} rows={tableRows}>
      <ChartCard
        title="Waste by dish"
        description="Portions prepared but not eaten, most first"
        summary="Portions not eaten for each dish"
        loading={loading}
        error={error}
        empty={!loading && rows.length === 0}
        height={Math.max(220, rows.length * 40 + 60)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={axisTick} allowDecimals={false} />
            <YAxis type="category" dataKey="meal" tick={axisTick} width={170} />
            <Tooltip {...tooltipStyle} />
            <Bar dataKey="unused" name="Not eaten" fill={color(1)} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </ChartWithTable>
  )
}
