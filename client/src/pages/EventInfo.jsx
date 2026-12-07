import { Link, useParams } from 'react-router'
import { useCheckIn } from '../hooks/useCheckIn.js'
import { Button } from '../components/ui/button'
import EventCard from '../components/EventCard.jsx'
import CheckIn from '../components/CheckIn.jsx'

export default function EventInformation() {
  const { id } = useParams()

  // one hook for the whole page, so the event card and the check-in list share the same live data
  const checkIn = useCheckIn(id)

  const back = (
    <Button variant="outline" className="w-fit" nativeButton={false} render={<Link to="/" />}>
      ← Back to events
    </Button>
  )

  if (checkIn.loading || checkIn.error) {
    return (
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        {back}
        {checkIn.loading && <p className="text-muted-foreground">Loading event...</p>}
        {checkIn.error && <p role="alert">Could not load event: {checkIn.error}</p>}
      </main>
    )
  }

  // the card shows the live counts, so it moves when someone is ticked; everything else is the event as before
  const event = { ...checkIn.event, registered: checkIn.counts.registered, attended: checkIn.counts.attended }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4">
      {back}
      <h1 className="sr-only">{event.name}</h1>
      <EventCard event={event} />
      <CheckIn checkIn={checkIn} />
    </main>
  )
}