# API reference

Base URL in development: `http://localhost:3001/api` (the frontend calls `/api/...` and Vite proxies it).
All responses are JSON. Errors are always `{ "error": "message" }` with status **400** (bad input), **404** (not found) or **500** (server problem).
Timestamps are ISO strings with an offset (`2026-11-29T12:30:00+00:00`); show them in `Europe/London` time (see `client/src/lib/format.js`).
Frontend helpers for every endpoint live in `client/src/api/`.

### `GET /api/health`
-> `{ "ok": true }`. Answers as long as the API is running; it does not touch the database.

## Events

### `GET /api/events`
A page of events. Query (all optional): `when=upcoming|past|all` (default `upcoming`), `from=YYYY-MM-DD`, `to=YYYY-MM-DD`, `location=<id>`, `limit` (1-100, default 20), `offset`.
Upcoming is soonest first, past is most recent first. -> `{ items: [event], total }`

```json
{ "id": 752, "name": "Gosforth Sunday Lunch",
  "start": "2026-11-29T12:30:00+00:00", "end": "2026-11-29T14:30:00+00:00",
  "location": { "id": 7, "name": "Gosforth Methodist Hall", "city": "Newcastle upon Tyne", "postcode": "NE3 1DX" },
  "capacity": 55, "predicted": 32, "registered": 27, "attended": 0,
  "volunteers": { "needed": 3, "booked": 3 } }
```

### `GET /api/events/:id`
One event (same shape). 404 if it does not exist.

### `GET /api/events/:id/attendees`
Everyone registered, sorted by name. `meal` is null if none was chosen. -> `[attendee]`

```json
{ "id": 4264, "name": "Alfie Milburn", "dietary": ["Vegan"], "meal": "Lentil Potato Curry",
  "attended": false, "walkIn": false, "checkedInAt": null, "registeredAt": "2026-11-23T16:41:08+00:00" }
```
`checkedInAt` is when they were ticked off (null if not arrived, and for data from before arrival times were recorded). `walkIn` is true for people added on the day.

### `GET /api/events/:id/checkin`
Everything the check-in screen needs in one request; poll this to keep a screen live (the `useCheckIn` hook does).
Counts are worked out from the returned list, so they always agree with it. `menu` is empty if the event has no menu yet.
```json
{ "serverTime": "2026-11-29T12:41:03.512Z",
  "event": { "...": "same shape as GET /api/events/:id" },
  "counts": { "registered": 27, "attended": 3, "notArrived": 24, "walkIns": 1, "overCapacity": false },
  "attendees": [ { "id": 4264, "name": "Alfie Milburn", "dietary": [], "meal": "Lentil Potato Curry",
                   "attended": true, "walkIn": false, "checkedInAt": "2026-11-29T12:30:11+00:00", "registeredAt": "..." } ],
  "menu": [ { "id": 1, "name": "Lentil Potato Curry", "stock": 21, "chosen": 12, "remaining": 9,
              "satisfies": [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14] } ] }
```
`satisfies` lists the dietary requirement ids a meal suits; a meal suits a person when it covers all of theirs.

### `PATCH /api/events/:id/attendees/:attendeeId`
Check someone in or out. Body: `{ "attended": true }` (must be a boolean). -> `{ "ok": true, "attended": true, "checkedInAt": "..." }`.
Safe to repeat: checking in someone who is already in keeps their first arrival time. Checking out clears it. 404 if that person is not registered for the event.

### `POST /api/events/:id/walk-ins`
Register someone on the day and check them in, in one step. Works on any event, at any time, and past capacity.
Body, a new person: `{ "name": "Sam Taylor", "dietary": [1, 6], "mealId": 2 }`; an existing person: `{ "attendeeId": 123, "mealId": 2 }`.
`mealId` is optional. `dietary` is only for new people (existing people keep their saved requirements).
-> **201** `{ "ok": true, "attendee": { ...attendee shape... }, "registered": 28, "capacity": 55, "overCapacity": false }`

Errors are `{ "error": "..." }` with a message written for people:
- **409** "That meal has run out. Choose another meal." / "That meal does not suit this person's dietary requirements" / "That meal is not on this event's menu" / "This person is already registered for this event. Find them in the list and check them in."
- **400** name missing or not 2 to 100 characters, both or neither of `name` and `attendeeId`, unknown dietary requirement.
- **404** event or person not found.

If two walk-ins take the last portion of a meal at the same moment, exactly one succeeds.

## Creating and editing events

Times are UK time. Send `"2026-12-10 12:30"` (or `"2026-12-10T12:30"`) and it is stored correctly whether or not the clocks have changed; a time that carries its own offset, such as `"2026-07-10T12:30:00+01:00"`, is used as it is.
A time that does not exist (the hour the clocks go forward) is refused, and on the repeated hour in October the earlier one is used. Responses give times with an offset, as everywhere else.

### `GET /api/events/suggestions?locationId=7&name=Gosforth Sunday Lunch&capacity=55`
Suggested figures for a new event, from history: the last 4 events with that name at the venue, otherwise the venue's last 8. `name` and `capacity` are optional. The screen should prefill with these but let the organiser change them.
```json
{ "basis": "series", "basedOn": 4, "rough": false, "capacity": 55, "predicted": 38, "volunteersNeeded": 5,
  "message": "Based on the last 4 events called \"Gosforth Sunday Lunch\" at this venue." }
```
`basis` is `series`, `venue` or `none` (no history; the figures are `null`). `rough` is true when fewer than 3 events were used.

### `POST /api/events`
Body: `{ "name": "Gosforth Sunday Lunch", "locationId": 7, "start": "2026-12-13 12:30", "end": "2026-12-13 14:30", "capacity": 55, "predicted": 38, "volunteersNeeded": 5 }`. All seven are required.
-> **201** `{ "ok": true, "event": { ...event shape... }, "warnings": [] }`
- `warnings` lists other events at the same venue that overlap in time. It is advice, not an error: show it and let the organiser decide.
- **400** (plain message): name, times, whole numbers out of range, end not after start, an event longer than 24 hours, predicted attendance above capacity, a venue that does not exist.
- **409**: the venue has been retired.

### `PATCH /api/events/:id`
Body: any of the same fields. -> `{ "ok": true, "event": { ... }, "warnings": [] }`
- **409** "This event has finished, so it cannot be edited." (finished events feed the reports, so they are read-only).
- **409** "N people are already registered, so capacity cannot be lower than N."
- 400 and 409 for the same reasons as creating; 404 if the event does not exist.

### `DELETE /api/events/:id`
Only an event with nothing attached can be deleted. -> `{ "ok": true, "deleted": true }`, or **409** "This event cannot be deleted because it has 27 registrations, 3 volunteers and a menu." Cancelling an event that has registrations is not available yet.

## People and reference data

### `GET /api/attendees?search=sam&eventId=752&limit=10`
Find existing people by name (at least 2 characters, limit 1-20, default 10). Names and dietary needs only, never contact details.
With `eventId`, each result says whether they are already registered for that event.
-> `[{ "id": 4264, "name": "Alfie Milburn", "dietary": ["Vegan"], "dietaryIds": [1], "registeredForEvent": true }]`

### `GET /api/dietary-requirements`
-> `[{ "id": 1, "name": "Vegan" }, ...]`. Small and rarely changes, so it is safe to cache.

## Venues

Venues are the places events happen. A venue that has events is **retired** rather than deleted: it stays on past events and in the reports, but is no longer offered when creating events.
(Needs `server/db/venues.sql`.)

### `GET /api/locations?status=active|retired|all`
Default `active`, which is what the event form should offer. The venues screen can pass `status=all`. -> `[venue]`, ordered by name.
```json
{ "id": 4, "name": "Sunderland Minster", "street": "Church Ln", "city": "Sunderland", "postcode": "SR1 3ET",
  "active": true, "events": 147, "upcomingEvents": 12 }
```
For fill rate, show rate and other statistics per venue, use `GET /api/reports/venues` (same venue ids).

### `GET /api/locations/:id`
One venue (same shape). 404 if it does not exist.

### `POST /api/locations`
Body: `{ "name": "Heaton Community Centre", "street": "Chillingham Rd", "city": "Newcastle upon Tyne", "postcode": "ne6 5lp" }`. All four are required.
The postcode is tidied to `NE6 5LP`; only its general UK shape is checked, not that it exists.
-> **201** `{ "ok": true, "venue": { ... } }`. **409** "A venue with that name and postcode already exists". **400** with a plain message for anything missing or the wrong length.

### `PATCH /api/locations/:id`
Body: any of `name`, `street`, `city`, `postcode`, `active`. `{ "active": false }` retires a venue and `{ "active": true }` brings it back.
-> `{ "ok": true, "venue": { ... }, "warnings": [] }`. Retiring a venue that still has upcoming events adds a warning (they are not affected).

### `DELETE /api/locations/:id`
A venue with no events is deleted. One that has events is retired instead; the response says which happened.
-> `{ "ok": true, "outcome": "deleted" | "retired", "message": "...", "venue": { ... } | null, "warnings": [] }`. Show `message` to the person.

## Reports (read-only)

"Past" figures only count events that have finished. Rates are percentages (0-100, one decimal). Months and quarters are UK time and given as the first day (`2025-03-01`).
Time-series endpoints (`monthly`, `meals`, `dietary`) accept `?from=YYYY-MM-DD&to=YYYY-MM-DD`.

### `GET /api/reports/overview`
`{ summary, byLocation: [], dietary: [] }` - headline totals (`totalEvents`, `upcomingEvents`, `pastEvents`, `pastRegistered`, `pastAttended`, ...), per-venue totals and dietary demand.

### `GET /api/reports/events`
Per-event rows with dietary counts. Same filters as `/api/events` but defaults to past events, default limit 50 (max 100). -> `{ items: [event + { dietary: { "Vegan": 4, "Halal": 7 } }], total }`

### `GET /api/reports/monthly`
`{ items: [...] }`, one per month:
```json
{ "month": "2025-03-01", "events": 14, "registered": 905, "attended": 702, "capacity": 1130,
  "predicted": 690, "fillRate": 80.1, "showRate": 77.6, "volunteersNeeded": 98, "volunteersBooked": 91,
  "understaffedEvents": 3, "understaffedRate": 21.4 }
```

### `GET /api/reports/venues`
`{ items: [...] }`, one per venue, busiest first. `staffBias` is the average % by which the recorded staff forecast over (+) or under (-) shoots real attendance; `staffMape` / `modelMape` are average absolute % errors of the staff forecast and the history-based model.
```json
{ "id": 4, "name": "Sunderland Minster", "city": "Sunderland", "events": 135, "registered": 12341, "attended": 9539,
  "capacity": 15860, "fillRate": 77.8, "showRate": 77.3, "understaffedRate": 19.3,
  "staffBias": -6, "staffMape": 9.5, "modelMape": 13 }
```

### `GET /api/reports/forecast-accuracy`
`{ items: [...] }`, one per quarter: `{ "quarter": "2026-07-01", "events": 40, "staffMape": 6.9, "modelMape": 15.1, "staffBias": 1.9, "modelBias": 6 }`

### `GET /api/reports/meals`
Tidy rows (one per month per meal): `{ "month": "2021-12-01", "mealId": 1, "mealName": "Lentil Potato Curry", "chosen": 115, "eaten": 95, "stock": 125 }` -> `{ items: [...] }`
`chosen` = people who booked it, `eaten` = of those, who attended, `stock` = portions prepared.

### `GET /api/reports/dietary`
`{ monthly: [...], byVenue: [...] }`. A "registration" is one person booked on one event; `share` is the % of registrations in that month / venue carrying the requirement.
```json
{ "month": "2021-12-01", "requirementId": 1, "name": "Vegan", "registered": 17, "attended": 13, "totalRegistered": 326, "share": 5.2 }
{ "venueId": 1, "venue": "The Cluny", "requirementId": 1, "name": "Vegan", "registered": 403, "totalRegistered": 6781, "share": 5.9 }
```

### `GET /api/reports/forecast/upcoming?limit=10`
Forecast for the next events (limit 1-40). `modelError` is the model's recent average % error; `method` explains each number in words.
```json
{ "modelError": 11.9,
  "items": [ { "event": { "id": 752, "name": "...", "start": "...", "location": { "id": 7, "name": "...", "city": "..." },
                          "capacity": 55, "registeredNow": 27, "staffPredicted": 32,
                          "volunteers": { "needed": 3, "booked": 3 }, "menuPlanned": true },
               "forecast": { "attended": 31, "attendedRange": [27, 35], "registered": 39,
                             "meals": [ { "mealId": 1, "name": "Lentil Potato Curry", "share": 49,
                                          "expectedChosen": 19, "expectedEaten": 15, "stock": 21, "shortfall": false } ],
                             "dietary": [ { "requirementId": 2, "name": "Vegetarian", "share": 14.4, "expectedRegistered": 6 } ] } } ] }
```
`stock` is null (and `menuPlanned` false) until the event has a menu. `shortfall: true` means expected bookings exceed the portions prepared.
