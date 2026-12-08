import { useState} from "react";
import { Button } from "./ui/button";
import { Card, CardTitle, CardContent, CardDescription, CardHeader } from "./ui/card";


// only shows things. Loading, refreshing and saving all live in useCheckIn, 
// which the page (EventInfo.jsx) calls once and passes in as 'checkIn'

export default function CheckIn({ checkIn}) {
  const {event, attendees, counts, saving, saveErrors, setAttended, connectionLost, lastUpdated } = checkIn;

  // search is screen-only state: it filters the list the hook already holds
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const visible = term ? attendees.filter((p) => p.name.toLowerCase().includes(term)) : attendees;

  const clock = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check In</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription aria-live="polite">
          Arrived: {counts.attended} / {counts.registered} 
          {counts.walkIns > 0 &&
          `, including ${counts.walkIns} walk-in${counts.walkIns === 1 ? "" : "s"}`}</CardDescription>

          {counts.overCapacity && (
            <p role="alert">
              Over Capacity: {counts.registered} booked for {event.capacity} places.
            </p>
          )}

          {connectionLost ? (
            <p role="alert">
              No Connection. Showing the last update at {lastUpdated?.toLocaleTimeString("en-GB")}. Changes may not be saved.
            </p>
          ) : (
            lastUpdated && <p>Last updated at {lastUpdated.toLocaleTimeString("en-GB")}</p>
          )}

          <input
            type="search"
            aria-label="Search Attendees by Name"
            placeholder="Search by Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            /> 

          {attendees.length === 0 && <p>No one is registered for this event yet.</p>}
          {attendees.length > 0 && visible.length === 0 && (
            <p>No one matches that search.</p>
          )}
          <ul>
            {visible.map((p) => (
              <li key={p.id}>
                <span>
                  {p.name}
                  {p.meal && ` ${p.meal}`}
                  {p.dietary.length > 0 && ` (${p.dietary.join(", ")})`}
                  {p.walkIn && " (walk-in)"}
                </span>{" "}
                {/* State in words, not colour alone*/}
                <span>
                  {p.attended
                    ? `Arrived${p.checkedInAt ? ` at ${clock(p.checkedInAt)}` : ""}`
                    : "Not arrived"}
                </span>{" "}
                {/* Only this person's button is disabled while their save is in flight */}
                <Button size="sm" disabled={saving[p.id]} onClick={() => setAttended(p.id, !p.attended)}>
                  {p.attended ? "Undo" : "Check In"}
                </Button>
                {saveErrors[p.id] && (
                  <span role="alert">
                    {" "}{saveErrors[p.id].message}{" "}
                    <Button size="sm" variant="outline" onClick={() => setAttended(p.id, saveErrors[p.id].wanted)}>
                      Not saved. Tap to retry.
                    </Button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
  );
}