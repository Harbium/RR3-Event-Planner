# API reference

The Express API behind the RR3 Event Planner. Every path starts with `/api`. Requests and responses are JSON.

- **Errors** always look like `{ "error": "message" }`, with `400` (bad input), `404` (not found), `409` (not allowed right now, for example a meal has run out) or `500` (something failed on the server).
- **Times.** Send them as UK time (`2026-12-10 12:30` or `2026-12-10T12:30`), or with your own offset (`2026-12-10T12:30Z`). They come back as ISO timestamps, for example `2026-12-10T12:30:00+00:00`. The screens show them in UK time.
- **No login.** Anyone who can reach the API can call every endpoint, including the ones that change data. Login was out of scope for this project.

## Endpoints

| Method and path | What it does |
|---|---|
| `GET /api/health` | `{ "ok": true }` if the API is running |
| `GET /api/events` | A page of events |
| `GET /api/events/:id` | One event |
| `POST /api/events` | Create an event |
| `PATCH /api/events/:id` | Change an event that has not finished |
| `GET /api/events/suggestions` | Starting figures for a new event, worked out from past ones |
| `GET /api/events/:id/attendees` | Everyone registered for an event |
| `GET /api/events/:id/checkin` | Everything the check-in screen needs, in one request |
| `PATCH /api/events/:id/attendees/:attendeeId` | Check someone in or out |
| `POST /api/events/:id/walk-ins` | Add someone on the day and check them in |
| `GET /api/locations` | The venues |
| `GET /api/dietary-requirements` | The dietary requirements to pick from |
| `GET /api/volunteers` | All volunteers |
| `GET /api/volunteers/roles` | Volunteer roles |
| `POST /api/volunteers` | Add a volunteer |
| `PUT /api/volunteers/:id` | Change a volunteer |
| `DELETE /api/volunteers/:id` | Remove a volunteer |
| `GET /api/reports/summary` | Headline numbers and history charts for a date range |
| `GET /api/reports/next-events` | Meals needed for the next events, against the portions planned |

## Events

**`GET /api/events`** takes these optional query values:
- `when`: `upcoming` (the default), `past` or `all`
- `from`, `to`: dates as `YYYY-MM-DD`
- `location`: a venue id
- `limit`: 1 to 100, default 20
- `offset`

Upcoming events come soonest first, and past events most recent first.

```json
{ "items": [ {
    "id": 764, "name": "Christmas Community Lunch",
    "start": "2026-12-15T12:30:00+00:00", "end": "2026-12-15T15:30:00+00:00",
    "location": { "id": 9, "name": "Byker Community Trust", "city": "Newcastle upon Tyne", "postcode": "NE6 2AB" },
    "capacity": 70, "predicted": 61, "registered": 12, "attended": 0,
    "volunteers": { "needed": 8, "booked": 7 } } ],
  "total": 68 }
```

`GET /api/events/:id` returns one event in the same shape.

**`POST /api/events`** needs every field. `PATCH /api/events/:id` takes any of them.

```json
{ "name": "Heaton Community Lunch", "locationId": 5, "start": "2027-01-20 12:30", "end": "2027-01-20 14:00",
  "capacity": 40, "predicted": 25, "volunteersNeeded": 3 }
```

The rules:
- The name must be 2 to 120 characters.
- The venue must be active.
- The end must be after the start, and an event can last at most 24 hours.
- The prediction can't be more than the capacity.
- An event that has finished can't be edited (`409`), because it feeds the reports.
- Capacity can't go below the number already registered.

Both requests return `{ "ok": true, "event": { ... }, "warnings": [] }`. A warning, never an error, lists other events at the same venue at the same time.

**`GET /api/events/suggestions?locationId=5&name=Heaton%20Community%20Lunch`** uses the last 4 events with that name at the venue, or the venue's last 8 if there are none.

```json
{ "basis": "series", "basedOn": 4, "rough": false, "capacity": 60, "predicted": 36, "volunteersNeeded": 4,
  "message": "Based on the last 4 events called \"Heaton Community Lunch\" at this venue." }
```

## Check-in and walk-ins

**`GET /api/events/:id/attendees`** returns a list of people:

```json
{ "id": 24, "name": "Abena Owusu", "dietary": [], "meal": "Grilled Chicken with Sweet Potatoes",
  "attended": false, "walkIn": false, "checkedInAt": null, "registeredAt": "2021-11-16T07:45:58+00:00" }
```

**`GET /api/events/:id/checkin`** returns the event, the people (as above), the menu and the counts. The screen asks for it every 4 seconds to stay live.

```json
{ "serverTime": "2026-12-10T16:50:57.327Z", "event": { ... },
  "counts": { "registered": 12, "attended": 0, "notArrived": 12, "walkIns": 0, "overCapacity": false },
  "attendees": [ ... ],
  "menu": [ { "id": 1, "name": "Lentil Potato Curry", "stock": 22, "chosen": 4, "remaining": 18,
              "satisfies": [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14] } ] }
```

`satisfies` lists the ids of the dietary requirements that meal is suitable for.

**`PATCH /api/events/:id/attendees/:attendeeId`** takes `{ "attended": true }` (or `false`) and returns `{ "ok": true, "attended": true, "checkedInAt": "..." }`. Checking in someone who is already in keeps their first arrival time.

**`POST /api/events/:id/walk-ins`** takes `{ "name": "Sam", "dietary": [1], "mealId": 1 }`. `dietary` holds requirement ids, and `mealId` is optional. The API also accepts `{ "attendeeId": 12, "mealId": 1 }` for someone already in the system. The whole thing happens in one locked database step, so two volunteers can't both give away the last portion.

```json
{ "ok": true, "attendee": { "id": 4339, "name": "Sam", "dietary": ["Vegan"], "meal": "Lentil Potato Curry",
  "attended": true, "walkIn": true, ... }, "registered": 13, "capacity": 70, "overCapacity": false }
```

A walk-in is allowed past capacity, and `overCapacity` says so. These are refused with `409` and a plain message:
- The meal has run out.
- The meal isn't on this event's menu.
- The meal doesn't suit the person's dietary requirements.
- The person is already registered.

## Venues and dietary requirements

**`GET /api/locations?status=active|retired|all`** returns active venues by default, which is what the event form offers:

```json
[ { "id": 9, "name": "Byker Community Trust", "street": "Raby St", "city": "Newcastle upon Tyne",
    "postcode": "NE6 2AB", "active": true } ]
```

**`GET /api/dietary-requirements`** returns `[ { "id": 1, "name": "Vegan" }, { "id": 2, "name": "Vegetarian" }, ... ]`.

## Volunteers

**`GET /api/volunteers`** returns `[ { "volunteer_id": 79, "name": "Aaron Hill", "email": "...", "phone": "..." } ]`, sorted by name.

**`GET /api/volunteers/roles`** returns `[ { "role_id": 1, "role_name": "...", "role_desc": "..." } ]`.

**`POST /api/volunteers`** takes `{ "name": "Sam Lee", "email": "sam@example.com", "phone": "07700 900123" }` and returns `201` with the saved volunteer. `PUT /api/volunteers/:id` takes the same fields and returns the saved volunteer.
- The name is required.
- Email and phone are optional, and are stored as empty if not given.

**`DELETE /api/volunteers/:id`** returns `{ "success": true }`. It also deletes that volunteer's past shifts.

## Reports

Both are read-only. They are worked out from three database views that summarise each event, and the definitions of
every figure are in `docs/REPORTS.md`.

**`GET /api/reports/summary?range=12m`** covers finished events. `range` is `1m`, `6m`, `12m` (the default) or `all`.
The time charts go by week for `1m` and by month otherwise, which `by` says. An event with people registered but nobody
checked in is left out of the attendance and food figures (`checkInMissing` counts them). Percentages have one decimal
place, or are `null` if there is nothing to divide by. The lists are cut to one item here:

```json
{
  "range": "12m", "by": "month",
  "headline": {"eventsHeld": 186, "peopleAttended": 8978, "showRate": 78.2, "foodWaste": 36.1, "fullyStaffed": 78.5, "checkInMissing": 12},
  "overTime": [ {"period": "2025-12-01", "registered": 1161, "attended": 959, "prepared": 1365, "booked": 1147, "eaten": 948} ],
  "byMeal": [ {"meal": "Lentil Potato Curry", "prepared": 4047, "booked": 3706, "eaten": 2893, "unused": 1154, "wastePct": 28.5} ],
  "dietary": [ {"requirement": "Vegetarian", "registered": 1491, "share": 12.7} ]
}
```

**`GET /api/reports/next-events?limit=8`** gives the next events, soonest first (`limit` up to 20). Expected people is
the prediction the organiser confirmed for the event. Each dish's share comes from what people booked at the venue over
the last 12 months, or at all venues if the venue has little history. `plannedPortions` is `null` until a menu is
planned. One event, with its dish list cut to two:

```json
{
  "id": 764, "name": "Christmas Community Lunch", "start": "2026-12-15T12:30:00+00:00", "venue": "Byker Community Trust", "expectedPeople": 61, "expectedMeals": 61, "plannedPortions": 75,
  "dishes": [ {"meal": "Lentil Potato Curry", "expected": 26, "planned": 22}, {"meal": "Chicken Fried Rice", "expected": 12, "planned": 22} ],
  "mayRunShort": ["Lentil Potato Curry"]
}
```
