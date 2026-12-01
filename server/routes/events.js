import { Router } from 'express';
import { HttpError } from '../lib/http.js';
import { parseId, parseEventFilters, parseWalkIn, parseEventInput, parseSuggestionQuery } from '../lib/params.js';
import {
  listEvents, getEvent, getEventAttendees, getEventMenu, setAttendance, addWalkIn,
  createEvent, updateEvent, removeEvent, suggestEventFigures,
} from '../queries/events.js';

const router = Router();

// GET /api/events  (when, from, to, location, limit, offset)
router.get('/', async (req, res) => {
  res.json(await listEvents(parseEventFilters(req.query)));
});

// GET /api/events/suggestions  starting figures for a new event, worked out from past ones.
// Has to sit above /:id, otherwise Express reads "suggestions" as an event id.
router.get('/suggestions', async (req, res) => {
  res.json(await suggestEventFigures(parseSuggestionQuery(req.query)));
});

// POST /api/events  create an event. start and end are UK time unless they carry an offset.
router.post('/', async (req, res) => {
  const { event, warnings } = await createEvent(parseEventInput(req.body));
  res.status(201).json({ ok: true, event, warnings });
});

// PATCH /api/events/:id  change any of the same fields
router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'event id');
  const result = await updateEvent(id, parseEventInput(req.body, { partial: true }));
  if (!result) throw new HttpError(404, 'Event not found');
  res.json({ ok: true, ...result });
});

// DELETE /api/events/:id  only works while the event has no registrations, volunteers or menu
router.delete('/:id', async (req, res) => {
  const removed = await removeEvent(parseId(req.params.id, 'event id'));
  if (!removed) throw new HttpError(404, 'Event not found');
  res.json({ ok: true, deleted: true });
});

// GET /api/events/:id
router.get('/:id', async (req, res) => {
  const event = await getEvent(parseId(req.params.id, 'event id'));
  if (!event) throw new HttpError(404, 'Event not found');
  res.json(event);
});

// GET /api/events/:id/attendees
router.get('/:id/attendees', async (req, res) => {
  const id = parseId(req.params.id, 'event id');
  if (!(await getEvent(id))) throw new HttpError(404, 'Event not found');
  res.json(await getEventAttendees(id));
});

// GET /api/events/:id/checkin  everything the check-in screen needs in one request, so it can simply poll this.
// The counts come from the same list that is returned, so the two can never disagree.
router.get('/:id/checkin', async (req, res) => {
  const id = parseId(req.params.id, 'event id');
  const [event, attendees, menu] = await Promise.all([getEvent(id), getEventAttendees(id), getEventMenu(id)]);
  if (!event) throw new HttpError(404, 'Event not found');

  const attended = attendees.filter((a) => a.attended).length;
  res.json({
    serverTime: new Date().toISOString(),
    event,
    counts: {
      registered: attendees.length,
      attended,
      notArrived: attendees.length - attended,
      walkIns: attendees.filter((a) => a.walkIn).length,
      overCapacity: attendees.length > event.capacity,
    },
    attendees,
    menu,
  });
});

// PATCH /api/events/:id/attendees/:attendeeId  { "attended": true|false }  checks someone in or out
router.patch('/:id/attendees/:attendeeId', async (req, res) => {
  const eventId = parseId(req.params.id, 'event id');
  const attendeeId = parseId(req.params.attendeeId, 'attendee id');
  if (typeof req.body?.attended !== 'boolean') throw new HttpError(400, 'attended must be true or false');

  const result = await setAttendance(eventId, attendeeId, req.body.attended);
  if (!result) throw new HttpError(404, 'That attendee is not registered for this event');
  res.json({ ok: true, attended: req.body.attended, checkedInAt: result.checkedInAt });
});

// POST /api/events/:id/walk-ins  registers someone on the day and checks them in.
// Allowed past capacity (the response says overCapacity). A meal problem or a repeat registration comes back as a 409.
router.post('/:id/walk-ins', async (req, res) => {
  const eventId = parseId(req.params.id, 'event id');
  const input = parseWalkIn(req.body);
  const result = await addWalkIn(eventId, input);
  res.status(201).json({ ok: true, ...result });
});

export default router;
