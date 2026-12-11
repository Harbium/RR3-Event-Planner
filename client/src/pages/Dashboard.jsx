import { Link } from 'react-router'
import ReportsSummary from '../components/reports/ReportsSummary.jsx'
import EventsList from '../components/EventsList.jsx'
import { fetchEvents } from '../api/events.js'
import { useFetch } from '../hooks/useFetch.js'
import PageLayout from '@/layouts/PageLayout'
import { Button } from '@/components/ui/button'
import { StatusMessage } from '@/components/ui/status-message'

const NEXT_EVENTS = 5

// The dashboard is a stack of sections, top to bottom. To add one, put a new <section> (or a component)
// inside the layout. Each section loads its own data, so sections do not depend on each other.
export default function Dashboard() {
  const { data, loading, error } = useFetch(
    (opts) => fetchEvents({ when: 'upcoming', limit: NEXT_EVENTS }, opts),
    []
  )

  const links = (
    <>
      <Button nativeButton={false} render={<Link to="/events/new" />}>
        New event
      </Button>
      <Button variant="outline" nativeButton={false} render={<Link to="/events" />}>
        All events
      </Button>
      <Button variant="outline" nativeButton={false} render={<Link to="/volunteers" />}>
        Volunteers
      </Button>
      <Button variant="outline" nativeButton={false} render={<Link to="/reports" />}>
        All reports
      </Button>
    </>
  )

  return (
    <PageLayout title="Dashboard" actions={links}>
      <ReportsSummary />

      <section aria-labelledby="next-events-heading" className="flex flex-col gap-3">
        <h2 id="next-events-heading">Next events</h2>
        {loading && <StatusMessage type="loading" title="Loading events..." />}
        {error && <StatusMessage type="error" title="Could not load events">{error}</StatusMessage>}
        {data && <EventsList events={data.items} />}
      </section>
    </PageLayout>
  )
}
