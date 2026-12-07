import { useParams } from 'react-router'
import { useCheckIn } from '../hooks/useCheckIn.js'
import EventCard from '../components/EventCard.jsx'
import CheckIn from '../components/CheckIn.jsx'
import { useNavigate } from 'react-router'
import {Button} from '../components/ui/button.jsx'

export default function EventInformation() {
  const { id } = useParams()
  const navigate = useNavigate() // keep this above the early returns below

  const checkIn = useCheckIn(id)

  if (checkIn.loading) return <p>Loading event...</p>
  if (checkIn.error) return <p>Could not load event: {checkIn.error}</p>

  const event = { ...checkIn.event, registered: checkIn.counts.registered, attended: checkIn.counts.attended }

  return (
    <>
      <EventCard event={event} />
      <Button onClick={() => navigate(`/events/${id}/edit`)}>Edit event</Button>
      <CheckIn checkIn={checkIn} />
    </>
  )
}