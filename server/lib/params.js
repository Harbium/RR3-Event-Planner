// Validation of URL / query-string input. Everything from the client arrives as a string.
import { HttpError } from './http.js';
import { parseUkDateTime } from './time.js';

const bad = (message) => new HttpError(400, message);

export function parseId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw bad(`${name} must be a positive integer`);
  return n;
}

function text(query, name) {
  const v = query[name];
  if (v === undefined) return undefined;
  if (typeof v !== 'string') throw bad(`${name} must be a single value`);
  return v;
}

function oneOf(value, allowed, name) {
  if (!allowed.includes(value)) throw bad(`${name} must be one of: ${allowed.join(', ')}`);
  return value;
}

// 'YYYY-MM-DD' -> Date at 00:00 UTC (a day is close enough for filtering events)
function parseDay(value, name) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw bad(`${name} must look like YYYY-MM-DD`);
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw bad(`${name} is not a real date`);
  return d;
}

// ?from=YYYY-MM-DD&to=YYYY-MM-DD for report endpoints. Returns the same strings (validated) or undefined.
export function parseDateRange(query) {
  const from = text(query, 'from');
  const to = text(query, 'to');
  if (from) parseDay(from, 'from');
  if (to) parseDay(to, 'to');
  return { from, to };
}

export function parsePaging(query, { defaultLimit = 20, maxLimit = 100 } = {}) {
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  const offset = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit) {
    throw bad(`limit must be a whole number from 1 to ${maxLimit}`);
  }
  if (!Number.isInteger(offset) || offset < 0) throw bad('offset must be a whole number, 0 or more');
  return { limit, offset };
}

// Filters shared by GET /api/events and GET /api/reports/events
//   when=upcoming|past|all   (default upcoming)   from=YYYY-MM-DD   to=YYYY-MM-DD (inclusive)
//   location=<location id>   limit, offset
export function parseEventFilters(query, { defaultWhen = 'upcoming', defaultLimit = 20, maxLimit = 100 } = {}) {
  const when = oneOf(text(query, 'when') ?? defaultWhen, ['upcoming', 'past', 'all'], 'when');
  const from = text(query, 'from');
  const to = text(query, 'to');
  const location = text(query, 'location');
  const toDate = to ? parseDay(to, 'to') : null;
  if (toDate) toDate.setUTCDate(toDate.getUTCDate() + 1); // "to" includes the whole day
  return {
    when,
    from: from ? parseDay(from, 'from').toISOString() : null,
    to: toDate ? toDate.toISOString() : null,
    locationId: location ? parseId(location, 'location') : null,
    ...parsePaging(query, { defaultLimit, maxLimit }),
  };
}

// Body of POST /api/events/:id/walk-ins
//   { name: "Sam Taylor", dietary: [1, 6], mealId: 2 }     a new person
//   { attendeeId: 123, mealId: 2 }                         someone already in the system
// mealId is optional (null = no meal chosen).
export function parseWalkIn(body) {
  const b = body ?? {};
  const hasName = b.name !== undefined && b.name !== null && b.name !== '';
  const hasId = b.attendeeId !== undefined && b.attendeeId !== null;
  if (hasName === hasId) throw bad('Send either a name (new person) or an attendeeId (existing person)');

  let name = null;
  if (hasName) {
    if (typeof b.name !== 'string') throw bad('name must be text');
    name = b.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 100) throw bad('name must be 2 to 100 characters');
  }

  const dietary = b.dietary ?? [];
  if (!Array.isArray(dietary) || dietary.length > 20) throw bad('dietary must be a list of requirement ids');
  if (hasId && dietary.length > 0) throw bad('dietary is only for new people; existing people keep their saved requirements');

  return {
    name,
    attendeeId: hasId ? parseId(b.attendeeId, 'attendeeId') : null,
    mealId: b.mealId === undefined || b.mealId === null ? null : parseId(b.mealId, 'mealId'),
    requirementIds: [...new Set(dietary.map((d) => parseId(d, 'dietary id')))],
  };
}

// ---- venues --------------------------------------------------------------------------------------------
function cleanText(value, label, min, max) {
  if (typeof value !== 'string') throw bad(`${label} must be text`);
  const s = value.trim().replace(/\s+/g, ' ');
  if (s.length < min || s.length > max) throw bad(`${label} must be ${min} to ${max} characters`);
  return s;
}

// 'ne1 6qf' -> 'NE1 6QF'. Deliberately only checks the general UK shape, not that the postcode really exists.
export function normalisePostcode(value) {
  const compact = String(value ?? '').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z]{1,2}[0-9][A-Z0-9]?[0-9][A-Z]{2}$/.test(compact)) throw bad('Enter a UK postcode, for example NE1 6QF');
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

// Body of POST (all four fields needed) and PATCH (any of them, plus active) on /api/locations.
export function parseVenueInput(body, { partial = false } = {}) {
  const b = body ?? {};
  const out = {};
  for (const [key, label, min, max] of [['name', 'Venue name', 2, 100], ['street', 'Street', 2, 120], ['city', 'City', 2, 80]]) {
    if (b[key] === undefined) {
      if (!partial) throw bad(`${label} is required`);
      continue;
    }
    out[key] = cleanText(b[key], label, min, max);
  }
  if (b.postcode === undefined) {
    if (!partial) throw bad('Postcode is required');
  } else {
    out.postcode = normalisePostcode(b.postcode);
  }
  if (partial && b.active !== undefined) {
    if (typeof b.active !== 'boolean') throw bad('active must be true or false');
    out.active = b.active;
  }
  if (partial && Object.keys(out).length === 0) throw bad('Send at least one thing to change');
  return out;
}

// ?status=active|retired|all  (default given by the caller)
export function parseStatus(query, fallback = 'active') {
  return oneOf(text(query, 'status') ?? fallback, ['active', 'retired', 'all'], 'status');
}

// ---- events --------------------------------------------------------------------------------------------
function whole(value, label, min, max) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${label} must be a whole number from ${min} to ${max}`);
  return n;
}

function eventTime(value, label) {
  try {
    return parseUkDateTime(value);
  } catch (err) {
    throw bad(`${label} must be a date and time like 2026-12-10 12:30 (UK time): ${err.message}`);
  }
}

// Body of POST /api/events (everything needed) and PATCH /api/events/:id (any of them).
//   { name, locationId, start, end, capacity, predicted, volunteersNeeded }
// start and end are UK time ('2026-12-10 12:30') or carry their own offset ('2026-12-10T12:30:00+00:00').
// Rules that need other data (end after start, capacity against registrations, the venue) are checked in the query layer.
export function parseEventInput(body, { partial = false } = {}) {
  const b = body ?? {};
  const out = {};
  const present = (key, label) => {
    if (b[key] !== undefined) return true;
    if (!partial) throw bad(`${label} is required`);
    return false;
  };
  if (present('name', 'Event name')) out.name = cleanText(b.name, 'Event name', 2, 120);
  if (present('locationId', 'Venue')) out.locationId = parseId(b.locationId, 'venue');
  if (present('start', 'Start time')) out.start = eventTime(b.start, 'Start time');
  if (present('end', 'End time')) out.end = eventTime(b.end, 'End time');
  if (present('capacity', 'Capacity')) out.capacity = whole(b.capacity, 'Capacity', 1, 10000);
  if (present('predicted', 'Predicted attendance')) out.predicted = whole(b.predicted, 'Predicted attendance', 0, 10000);
  if (present('volunteersNeeded', 'Volunteers needed')) out.volunteersNeeded = whole(b.volunteersNeeded, 'Volunteers needed', 0, 100);
  if (partial && Object.keys(out).length === 0) throw bad('Send at least one thing to change');
  return out;
}

// ?locationId=7&name=Gosforth%20Sunday%20Lunch&capacity=55   (name and capacity optional)
export function parseSuggestionQuery(query) {
  const capacity = text(query, 'capacity');
  return {
    locationId: parseId(text(query, 'locationId'), 'locationId'),
    name: text(query, 'name')?.trim() || null,
    capacity: capacity === undefined ? null : whole(capacity, 'capacity', 1, 10000),
  };
}
