import { useState } from 'react'
import { Button } from './ui/button'
import { StatusMessage } from './ui/status-message'
import PageLayout from '@/layouts/PageLayout'
import { getReportSummary, getNextEvents } from '../api/reports.js'
import { useFetch } from '../hooks/useFetch.js'
import HeadlineNumbers from './reports/HeadlineNumbers'
import NextEventsChart from './reports/NextEventsChart'
import FoodTrendChart from './reports/FoodTrendChart'
import WasteByMealChart from './reports/WasteByMealChart'
import AttendanceTrendChart from './reports/AttendanceTrendChart'
import DietaryNeedsChart from './reports/DietaryNeedsChart'

const RANGES = [
  { value: '1m', label: 'Last month' },
  { value: '6m', label: '6 months' },
  { value: '12m', label: '12 months' },
  { value: 'all', label: 'All time' },
]

// The reports page: what the next events need, then how finished events went over the chosen range.
export default function Reports() {
  const [range, setRange] = useState('12m')
  const summary = useFetch((opts) => getReportSummary(range, opts), [range])
  const next = useFetch((opts) => getNextEvents(8, opts), [])
  const s = summary.data
  const state = { loading: summary.loading, error: summary.error }

  return (
    <PageLayout title="Reports" back={{ to: '/', label: 'Back to events' }} wide>

      <section className="flex flex-col gap-4">
        <h2>Coming up</h2>
        <NextEventsChart rows={next.data?.items} loading={next.loading} error={next.error} />
      </section>

      <section aria-labelledby="past-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="past-heading">How events went</h2>
          <div role="group" aria-label="Date range" className="flex flex-wrap gap-2">
            {RANGES.map((r) => (
              <Button
                key={r.value}
                size="sm"
                variant={range === r.value ? 'default' : 'outline'}
                aria-pressed={range === r.value}
                onClick={() => setRange(r.value)}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </div>

        {summary.error && <StatusMessage type="error" title="Could not load the reports">{summary.error}</StatusMessage>}
        {s && <HeadlineNumbers headline={s.headline} />}

        <div className="grid gap-4 lg:grid-cols-2">
          <FoodTrendChart rows={s?.overTime} by={s?.by} {...state} />
          <WasteByMealChart rows={s?.byMeal} {...state} />
          <AttendanceTrendChart rows={s?.overTime} by={s?.by} {...state} />
          <DietaryNeedsChart rows={s?.dietary} {...state} />
        </div>
      </section>
    </PageLayout>
  )
}
