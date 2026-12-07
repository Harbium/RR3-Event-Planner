import { Card, CardTitle, CardContent, CardDescription, CardHeader } from "./ui/card";
import { formatDate, formatTime } from "../lib/format";

// `event` is the API's event shape (see server/API.md)
// numbers sit in a 2 x 2 grid on phones and in one row from tablet size up
export default function EventCard({ event }) {
    const stats = [
        { label: "Registered", value: `${event.registered} / ${event.capacity}` },
        { label: "Attended", value: event.attended },
        { label: "Predicted", value: event.predicted },
        { label: "Volunteers", value: `${event.volunteers.booked} / ${event.volunteers.needed}` },
    ];

    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle>{event.name}</CardTitle>
                <CardDescription>
                    {event.location.name} · {formatDate(event.start)}, {formatTime(event.start)}–{formatTime(event.end)}
                </CardDescription>
            </CardHeader>

            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {stats.map((s) => (
                    <div key={s.label}>
                        <p className="text-sm text-muted-foreground">{s.label}</p>
                        <p className="text-2xl font-bold">{s.value}</p>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}