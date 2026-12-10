import { Link } from 'react-router'
import { Button } from '../ui/button'
import HeadlineNumbers from './HeadlineNumbers'
import AttendanceTrendChart from './AttendanceTrendChart'
import { getReportSummary } from '../../api/reports.js'
import { useFetch } from '../../hooks/useFetch.js'

// Compact reports block for the dashboard: the last 12 months' headline numbers and attendance,
// and the links to the other pages.
export default function ReportsSummary() {
  const { data, loading, error } = useFetch((opts) => getReportSummary('12m', opts), [])

  return (
    <section aria-labelledby="reports-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="reports-heading">Reports</h2>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<Link to="/events" />}>
            All Events
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link to="/volunteers" />}>
            Volunteers
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link to="/reports" />}>
            All reports
          </Button>
        </div>
      </div>

      {error && <p role="alert">Could not load reports: {error}</p>}
      {data && <HeadlineNumbers headline={data.headline} />}

      <AttendanceTrendChart rows={data?.overTime} by={data?.by} loading={loading} error={error} />
    </section>
  )
}
