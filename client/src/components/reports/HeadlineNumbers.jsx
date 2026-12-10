import { Card, CardHeader, CardTitle, CardDescription } from '../ui/card'

const pct = (value) => (value == null ? '-' : `${value}%`)

// The headline numbers from GET /api/reports/summary. Used on the reports page and the dashboard.
export default function HeadlineNumbers({ headline }) {
  const stats = [
    { label: 'Events held', value: headline.eventsHeld },
    { label: 'People attended', value: headline.peopleAttended.toLocaleString('en-GB') },
    { label: 'Show rate', value: pct(headline.showRate) },
    { label: 'Food waste', value: pct(headline.foodWaste) },
    { label: 'Events fully staffed', value: pct(headline.fullyStaffed) },
  ]
  const missing = headline.checkInMissing

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle style={{ fontSize: 'var(--text-stat)' }}>{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      {missing > 0 && (
        <p className="text-sm text-muted-foreground">
          {missing} event{missing === 1 ? '' : 's'} had people registered but nobody checked in, so{' '}
          {missing === 1 ? 'it is' : 'they are'} left out of the attendance and food figures.
        </p>
      )}
    </div>
  )
}
