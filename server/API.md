# API reference

The Express API behind the Event Planner. Every path below starts with `/api`.

- **Errors** come back as `{ "error": "message" }`, with `400` (bad input), `404` (not found), `409` (not allowed right now, such as a meal that has run out) or `500`.
- **No login.** Anyone can access the API currently as the login was out of project scope.

## Endpoints

| Endpoint | What it does |
|---|---|
| `GET /health` | `{ "ok": true }` when the API is running |
| `GET /events` | A page of events. Optional: `when` (`upcoming` by default, `past` or `all`), `from`, `to`, `location`, `limit` (up to 100), `offset` |
| `GET /events/:id` | One event |
| `POST /events` | Create an event |
| `PATCH /events/:id` | Change any of the same fields, unless the event has finished |
| `GET /events/suggestions?locationId=5&name=...` | Starting figures for a new event: the last 4 events with that name at the venue, or the venue's last 8 |
| `GET /events/:id/attendees` | Everyone registered for an event |
| `GET /events/:id/checkin` | The event, its attendees, menu and counts. The check-in screen asks for it every 4 seconds to stay up to date |
| `PATCH /events/:id/attendees/:attendeeId` | `{ "attended": true }` checks someone in, `false` checks them out |
| `POST /events/:id/walk-ins` | Add someone not on the attendee list and check them in (see below) |
| `GET /locations` | Venues. `status` is `active` (default), `retired` or `all` |
| `GET /dietary-requirements` | `[{ "id": 1, "name": "Vegan" }, ...]` |
| `GET /volunteers` | Every volunteer, including email and phone |
| `GET /volunteers/roles` | Volunteer roles |
| `POST /volunteers` | Add a volunteer: `{ name, email, phone }`. Only the name is required |
| `PUT /volunteers/:id` | Change a volunteer, with the same fields |
| `DELETE /volunteers/:id` | Remove a volunteer and their shifts |
| `GET /reports/summary` | Headline numbers and history charts. `range` is `1m`, `6m`, `12m` (default) or `all` |
| `GET /reports/next-events` | Meals needed for the next events (`limit`: 8 by default, up to 20) |

The two reports are explained in [`docs/REPORTS.md`](../docs/REPORTS.md).

## Events

To create an event, send `{ name, locationId, start, end, capacity, predicted, volunteersNeeded }`. 
Events need to follow these rules:
- The name is 2 to 120 characters.
- The venue is active.
- The end comes after the start, up to 24 hours later.
- The prediction is not greater than capacity.
- When changing an event, the capacity can't drop below the number already registered.
- Start and end time are UK time, for example: `2026-12-10 12:30`.

The reply is `{ ok, event, warnings }`.

## Walk-ins

`POST /events/:id/walk-ins` takes `{ "name": "string", "dietary": [int], "mealId": int }`. `dietary` holds requirement ids. `mealId` is optional. It runs as one locked database step - two volunteers cannot both give away the last portion.
