import { useNavigate } from 'react-router'
import { createEvent } from '../api/events.js'
import EventForm from '../components/EventForm.jsx'
 
// An empty form. The form fills capacity, predicted and volunteers from history once a venue is chosen.
const blank = { name: '', locationId: '', start: '', end: '', capacity: '', predicted: '', volunteersNeeded: '' }
 
export default function EventNew() {
  const navigate = useNavigate()
 
  return (
    <EventForm
      mode="create"
      title="New event"
      initialValues={blank}
      submitLabel="Create event"
      onSubmit={createEvent}
      onDone={(event) => navigate(`/events/${event.id}`)}
    />
  )
}