import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card'
import { StatusMessage } from '../ui/status-message'

// Wrapper every report chart uses: a card with a title and handles loading / error / empty states.
//   summary: one sentence describing what the chart shows, read out by screen readers.
export default function ChartCard({ title, description, loading, error, empty, summary, height = 320, children }) {
  let body
  if (loading) body = <StatusMessage type="loading" title="Loading..." />
  else if (error) body = <StatusMessage type="error" title="Could not load this chart">{error}</StatusMessage>
  else if (empty) body = <StatusMessage type="empty" title="No data to show yet." />
  else {
    body = (
      <div role="img" aria-label={summary ?? title} style={{ height }}>
        {children}
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  )
}
