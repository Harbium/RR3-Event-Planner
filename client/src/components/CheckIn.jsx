import { useState } from "react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Card, CardTitle, CardContent, CardDescription, CardHeader } from "./ui/card";

// only shows things. Loading, refreshing and saving all live in useCheckIn,
// which the page (EventInfo.jsx) calls once and passes in as 'checkIn'.
// On phones each person is a stacked row with a full width button,
// from tablet size up the name, status and button line up in columns.

// words that mean it's an allergy (shown in red) rather than a preference
const ALLERGY = /allerg|nut|gluten|dairy|lactose|milk|egg|fish|shellfish|sesame|soy|celery|mustard/i;

export default function CheckIn({ checkIn }) {
  const { event, attendees, counts, saving, saveErrors, setAttended, connectionLost, lastUpdated } = checkIn;

  // search is screen-only state: it filters the list the hook already holds
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const visible = term ? attendees.filter((p) => p.name.toLowerCase().includes(term)) : attendees;

  const clock = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Check In</CardTitle>
        <CardDescription aria-live="polite">
          <span className="text-2xl font-bold text-foreground">
            {counts.attended} / {counts.registered}
          </span>{" "}
          arrived
          {counts.walkIns > 0 && `, including ${counts.walkIns} walk-in${counts.walkIns === 1 ? "" : "s"}`}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {counts.overCapacity && (
          <p role="alert" className="rounded-md bg-(--status-warning-bg) px-3 py-2 text-(--status-warning)">
            ⚠ Over capacity: {counts.registered} booked for {event.capacity} places.
          </p>
        )}

        {connectionLost ? (
          <p role="alert" className="rounded-md bg-(--status-warning-bg) px-3 py-2 text-(--status-warning)">
            ⚠ No connection. Showing the last update at {lastUpdated?.toLocaleTimeString("en-GB", { timeZone: "Europe/London" })}. Changes may not be saved.
          </p>
        ) : (
          lastUpdated && (
            <p className="text-sm text-muted-foreground">Last updated at {lastUpdated.toLocaleTimeString("en-GB", { timeZone: "Europe/London" })}</p>
          )
        )}

        <Input
          type="search"
          aria-label="Search attendees by name"
          placeholder="Search by name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {attendees.length === 0 && <p className="text-muted-foreground">No one is registered for this event yet.</p>}
        {attendees.length > 0 && visible.length === 0 && (
          <p className="text-muted-foreground">No one matches that search.</p>
        )}

        <ul className="divide-y divide-border">
          {visible.map((p) => (
            <li
              key={p.id}
              className={`grid gap-2 py-3 sm:grid-cols-[1fr_9rem_8rem] sm:items-center sm:gap-4 ${
                p.dietary.some((d) => ALLERGY.test(d)) ? "bg-(--status-danger-bg)/40 -mx-2 px-2 rounded-md" : ""
              }`}
            >
              <div>
                <p className="font-semibold">
                  {p.name}
                  {p.walkIn && <span className="ml-2 text-sm font-normal text-muted-foreground">walk-in</span>}
                </p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {p.meal && <Badge variant="outline">{p.meal}</Badge>}
                  {p.dietary.map((d) =>
                    ALLERGY.test(d) ? (
                      <Badge key={d} variant="danger">⚠ {d}</Badge>
                    ) : (
                      <Badge key={d} variant="secondary">{d}</Badge>
                    )
                  )}
                </div>
              </div>

              {/* state in words, not colour alone */}
              <p className="text-sm text-muted-foreground">
                {p.attended ? `Arrived${p.checkedInAt ? ` at ${clock(p.checkedInAt)}` : ""}` : "Not arrived"}
              </p>

              {/* only this person's button is disabled while their save is in flight */}
              <Button
                className="w-full"
                variant={p.attended ? "outline" : "default"}
                disabled={saving[p.id]}
                onClick={() => setAttended(p.id, !p.attended)}
              >
                {p.attended ? "Undo" : "Check In"}
              </Button>

              {saveErrors[p.id] && (
                <div role="alert" className="text-sm text-(--status-danger) sm:col-span-3">
                  {saveErrors[p.id].message}{" "}
                  <Button size="sm" variant="outline" onClick={() => setAttended(p.id, saveErrors[p.id].wanted)}>
                    Not saved. Tap to retry.
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}