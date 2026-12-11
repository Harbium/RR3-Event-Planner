import HeadlineNumbers from './HeadlineNumbers'
import AttendanceTrendChart from './AttendanceTrendChart'
import { getReportSummary } from '../../api/reports.js'
import { useFetch } from '../../hooks/useFetch.js'
import { StatusMessage } from '../ui/status-message'

// Compact reports block for the dashboard: the last 12 months' headline numbers and attendance.
export default function ReportsSummary() {
  const { data, loading, error } = useFetch((opts) => getReportSummary('12m', opts), [])

  return (
    <section aria-labelledby="reports-heading" className="flex flex-col gap-4">
      <h2 id="reports-heading">The last 12 months</h2>
      {error && <StatusMessage type="error" title="Could not load reports">{error}</StatusMessage>}
      {data && <HeadlineNumbers headline={data.headline} />}
      <AttendanceTrendChart rows={data?.overTime} by={data?.by} loading={loading} error={error} />
    </section>
  )
}
