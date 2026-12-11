import { useNavigate, useParams } from 'react-router'
import { fetchEvent, updateEvent } from '../api/events.js'
import { useFetch } from '../hooks/useFetch.js'
import EventForm from '../components/EventForm.jsx'
import PageLayout from '@/layouts/PageLayout'
import { StatusMessage } from '@/components/ui/status-message'

// The API sends ISO times with an offset; <input type="datetime-local"> wants "YYYY-MM-DDTHH:mm"
// in UK time. (If client/src/lib/format.js already has a helper for this, use it instead.)
function toUkInput(iso) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

export default function EventEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: event, loading, error } = useFetch((opts) => fetchEvent(id, opts), [id])

  const back = { to: `/events/${id}`, label: 'Back to the event' }

  if (loading || error) {
    return (
      <PageLayout title="Edit event" back={back}>
        {loading && <StatusMessage type="loading" title="Loading event..." />}
        {error && <StatusMessage type="error" title="Could not load event">{error}</StatusMessage>}
      </PageLayout>
    )
  }

  // Finished events feed the reports, so the server refuses edits; say so up front rather than after typing
  if (new Date(event.end) < new Date()) {
    return (
      <PageLayout title="Edit event" back={back}>
        <StatusMessage type="warning" title="This event has finished, so it cannot be edited." />
      </PageLayout>
    )
  }

  const initialValues = {
    name: event.name,
    locationId: String(event.location.id),
    start: toUkInput(event.start),
    end: toUkInput(event.end),
    capacity: String(event.capacity),
    predicted: String(event.predicted ?? ''),
    volunteersNeeded: String(event.volunteers.needed),
  }

  return (
    <PageLayout title={`Edit ${event.name}`} back={back}>
      <EventForm
        mode="edit"
        initialValues={initialValues}
        submitLabel="Save changes"
        onSubmit={(body) => updateEvent(id, body)}
        onDone={() => navigate(`/events/${id}`)}
        onCancel={() => navigate(`/events/${id}`)}
        currentLocation={event.location}
      />
    </PageLayout>
  )
}