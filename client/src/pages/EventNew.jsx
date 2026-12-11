import { useNavigate } from 'react-router'
import { createEvent } from '../api/events.js'
import EventForm from '../components/EventForm.jsx'
import PageLayout from '@/layouts/PageLayout'

// An empty form. The form fills capacity, predicted and volunteers from history once a venue is chosen.
const blank = { name: '', locationId: '', start: '', end: '', capacity: '', predicted: '', volunteersNeeded: '' }

export default function EventNew() {
  const navigate = useNavigate()

  // Cancel goes back to wherever the organiser came from, or to the dashboard if they opened this page directly
  const cancel = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))

  return (
    <PageLayout title="New event" back={{ to: '/', label: 'Back to events' }}>
      <EventForm
        mode="create"
        initialValues={blank}
        submitLabel="Create event"
        onSubmit={createEvent}
        onDone={(event) => navigate(`/events/${event.id}`)}
        onCancel={cancel}
      />
    </PageLayout>
  )
}
