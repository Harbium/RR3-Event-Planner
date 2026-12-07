import EventCard from "./EventCard.jsx";
import { Link } from "react-router";
import { Button } from "./ui/button";

// A list of event cards, each with a button to open the event.
// The page decides the heading (so it fits the page's heading levels); `title` is optional.
// One column on phones, two side by side from tablet size up.
function EventsList({ events, title }) {
    return (
        <section className="flex flex-col gap-3">
            {title && <h2>{title}</h2>}
            {events.length === 0 && <p className="text-muted-foreground">No events to show.</p>}
            <div className="grid gap-4 md:grid-cols-2">
                {events.map((event) => (
                    <div key={event.id} className="flex flex-col gap-2">
                        <EventCard event={event} />
                        <Button
                            variant="outline"
                            className="w-full"
                            nativeButton={false}
                            render={<Link to={`/events/${event.id}`} />}
                        >Open Event</Button>
                    </div>
                ))}
            </div>
        </section>
    )
}

export default EventsList;