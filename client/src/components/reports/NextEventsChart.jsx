import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartWithTable from './ChartWithTable'
import { axisTick, color, gridStroke, tooltipStyle } from './chartTheme'

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' })

// Meals needed for each of the next events against the portions planned. Meals needed comes from the
// prediction the organiser confirmed for the event and what people usually choose at that venue.
export default function NextEventsChart({ rows = [], loading, error }) {
  const data = rows.map((e) => ({ ...e, label: `${day(e.start)}, ${e.venue}` }))
  const short = data.filter((e) => e.mayRunShort.length > 0).length

  const tableColumns = ['Event', 'Date', 'Venue', 'Expected people', 'Meals needed', 'Portions planned', 'May run short']
  const tableRows = data.map((e) => [
    e.name,
    day(e.start),
    e.venue,
    e.expectedPeople,
    e.expectedMeals,
    e.plannedPortions ?? 'No menu yet',
    e.mayRunShort.length ? e.mayRunShort.join(', ') : '-',
  ])

  return (
    <ChartWithTable title="Meals needed for the next events" columns={tableColumns} rows={tableRows}>
      <ChartCard
        title="Meals needed for the next events"
        description={`Meals needed against portions planned.${short ? ` ${short} event${short === 1 ? '' : 's'} may run short of a dish: see the table.` : ''}`}
        summary="Meals needed and portions planned for each of the next events"
        loading={loading}
        error={error}
        empty={!loading && data.length === 0}
        height={Math.max(240, data.length * 44 + 70)}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
            <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tick={axisTick} allowDecimals={false} />
            <YAxis type="category" dataKey="label" tick={axisTick} width={200} />
            <Tooltip {...tooltipStyle} />
            <Legend />
            <Bar dataKey="expectedMeals" name="Meals needed" fill={color(0)} />
            <Bar dataKey="plannedPortions" name="Portions planned" fill={color(2)} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </ChartWithTable>
  )
}
