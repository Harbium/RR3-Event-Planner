import { Router } from 'express';
import { HttpError } from '../lib/http.js';
import { parseId, parseVenueInput, parseStatus } from '../lib/params.js';
import { listVenues, getVenue, createVenue, updateVenue, removeVenue } from '../queries/locations.js';

const router = Router();

const upcomingWarning = (venue) =>
  venue && !venue.active && venue.upcomingEvents > 0
    ? [`This venue still has ${venue.upcomingEvents} upcoming event${venue.upcomingEvents === 1 ? '' : 's'}. They are not affected, but you cannot create new events here.`]
    : [];

// GET /api/locations?status=active|retired|all   (default active: what the event form offers)
// -> [{ id, name, street, city, postcode, active, events, upcomingEvents }]
router.get('/', async (req, res) => {
  res.json(await listVenues({ status: parseStatus(req.query, 'active') }));
});

// GET /api/locations/:id -> one venue (404 if it does not exist)
router.get('/:id', async (req, res) => {
  const venue = await getVenue(parseId(req.params.id, 'venue id'));
  if (!venue) throw new HttpError(404, 'Venue not found');
  res.json(venue);
});

// POST /api/locations   body { name, street, city, postcode } -> 201 { ok, venue }
router.post('/', async (req, res) => {
  const venue = await createVenue(parseVenueInput(req.body));
  res.status(201).json({ ok: true, venue });
});

// PATCH /api/locations/:id   body: any of name, street, city, postcode, active -> { ok, venue, warnings }
// { "active": false } retires a venue, { "active": true } brings it back.
router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'venue id');
  const venue = await updateVenue(id, parseVenueInput(req.body, { partial: true }));
  if (!venue) throw new HttpError(404, 'Venue not found');
  res.json({ ok: true, venue, warnings: upcomingWarning(venue) });
});

// DELETE /api/locations/:id -> { ok, outcome: 'deleted' | 'retired', message, venue, warnings }
// A venue with no events is deleted. One that has events is retired instead, so past events and reports keep working.
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'venue id');
  const result = await removeVenue(id);
  if (!result) throw new HttpError(404, 'Venue not found');

  if (result.outcome === 'deleted') {
    return res.json({ ok: true, outcome: 'deleted', message: 'Venue deleted.', venue: null, warnings: [] });
  }
  const n = result.venue.events;
  res.json({
    ok: true,
    outcome: 'retired',
    message: `This venue has ${n} event${n === 1 ? '' : 's'}, so it was retired instead of deleted. It stays on past events and in the reports, but is no longer offered for new events.`,
    venue: result.venue,
    warnings: upcomingWarning(result.venue),
  });
});

export default router;
