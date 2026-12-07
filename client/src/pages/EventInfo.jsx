import { useParams } from 'react-router'
import { useCheckIn } from '../hooks/useCheckIn.js'
import EventCard from '../components/EventCard.jsx'
import CheckIn from '../components/CheckIn.jsx'
import { Link } from 'react-router'
import {Button} from '../components/ui/button.jsx'

export default function EventInformation() {
  const { id } = useParams()

  // one hook for the whole page, so the event card and the check-in list share the same live data
  const checkIn = useCheckIn(id)

  if (checkIn.loading) return <p>Loading event...</p>
  if (checkIn.error) return <p>Could not load event: {checkIn.error}</p>

  // the card shows the live counts, so it moves when someone is ticked; everything else is the event as before 
  const event = { ...checkIn.event, registered: checkIn.counts.registered, attended: checkIn.counts.attended }

  return (
    <>
      <EventCard event = {event} />
      {new Date(event.end) > new Date() && (
        <Button asChild>
          <Link to={`/events/${id}/edit`}>Edit event</Link>
        </Button>
      )}
    </>
  )}
