import { Link, useParams, useNavigate } from 'react-router'
import { useCheckIn } from '../hooks/useCheckIn.js'
import { useFetch } from '../hooks/useFetch.js'
import { StatusMessage } from '@/components/ui/status-message'
import { getDietaryRequirements } from '../api/events.js'
import { Button } from '../components/ui/button'
import EventCard from '../components/EventCard.jsx'
import CheckIn from '../components/CheckIn.jsx'
import WalkInForm from '../components/WalkInForm.jsx'

export default function EventInformation() {
  const { id } = useParams()
  const navigate = useNavigate() // keep this above the early returns below

  // one hook for the whole page, so the event card and the check-in list share the same live data
  const checkIn = useCheckIn(id)
  const dietary = useFetch(getDietaryRequirements, []) // the walk-in form's checkboxes

  const back = (
    <Button variant="outline" className="w-fit" nativeButton={false} render={<Link to="/" />}>
      ← Back to events
    </Button>
  )

  if (checkIn.loading || checkIn.error) {
    return (
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        {back}
        {checkIn.loading && <StatusMessage type="loading" title="Loading event..." />}
        {checkIn.error && <StatusMessage type="error" title="Could not load event">{checkIn.error}</StatusMessage>}
      </main>
    )
  }

  // the card shows the live counts, so it moves when someone is ticked. Everything else is the event as before
  const event = { ...checkIn.event, registered: checkIn.counts.registered, attended: checkIn.counts.attended }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4">
      {back}
      <h1 className="sr-only">{event.name}</h1>
      <EventCard event={event} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => navigate(`/events/${id}/edit`)}>Edit event</Button>
        <WalkInForm requirements={dietary.data ?? []} menu={checkIn.menu} onSave={checkIn.addWalkIn} />
      </div>
      <CheckIn checkIn={checkIn} />
    </main>
  )
}