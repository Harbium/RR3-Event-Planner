// All Supabase access for events. Routes call these; they never build queries themselves.
import { supabase } from '../supabase.js';
import { toEvent, toAttendee } from '../lib/mappers.js';
import { HttpError } from '../lib/http.js';
import { formatUk, formatUkTime } from '../lib/time.js';

const SUMMARY_COLUMNS = `
  event_id, name, location_id, location_venue_name, location_city, location_postcode,
  event_start_datetime, event_end_datetime, capacity, predicted_attendance, volunteers_needed,
  registered, attended, volunteers_booked`;

// Page of events. Upcoming = not finished yet, soonest first; past = most recent first.
export async function listEvents({ when, from, to, locationId, limit, offset }) {
  let q = supabase.from('event_summary').select(SUMMARY_COLUMNS, { count: 'exact' });

  const now = new Date().toISOString();
  if (when === 'upcoming') q = q.gte('event_end_datetime', now);
  if (when === 'past') q = q.lt('event_end_datetime', now);
  if (from) q = q.gte('event_start_datetime', from);
  if (to) q = q.lt('event_start_datetime', to);
  if (locationId) q = q.eq('location_id', locationId);

  q = q
    .order('event_start_datetime', { ascending: when !== 'past' })
    .order('event_id', { ascending: true }) // tie-breaker so paging is stable
    .range(offset, offset + limit - 1);

  const { data, error, count } = await q;
  if (error) throw error;
  return { items: data.map(toEvent), total: count };
}

// One event, or null if it does not exist.
export async function getEvent(id) {
  const { data, error } = await supabase
    .from('event_summary')
    .select(SUMMARY_COLUMNS)
    .eq('event_id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toEvent(data) : null;
}

const ATTENDEE_SELECT = `
  attended, registered_at, walk_in, checked_in_at,
  attendees ( attendee_id, attendee_name,
              attendee_requirements ( dietary_requirements ( requirement_name ) ) ),
  event_meals ( meals ( meal_name ) )
`;

// Everyone registered for an event, with dietary requirements and their chosen meal.
export async function getEventAttendees(eventId) {
  const { data, error } = await supabase
    .from('event_attendees')
    .select(ATTENDEE_SELECT)
    .eq('event_id', eventId);
  if (error) throw error;
  return data.map(toAttendee).sort((a, b) => a.name.localeCompare(b.name));
}

// One registered person (same shape as above), or null.
export async function getEventAttendee(eventId, attendeeId) {
  const { data, error } = await supabase
    .from('event_attendees')
    .select(ATTENDEE_SELECT)
    .eq('event_id', eventId)
    .eq('attendee_id', attendeeId)
    .maybeSingle();
  if (error) throw error;
  return data ? toAttendee(data) : null;
}

// The event's menu with portions prepared / taken / left, and which dietary requirements each meal suits.
// The walk-in form uses this to offer only sensible meals.
export async function getEventMenu(eventId) {
  const { data, error } = await supabase
    .from('event_meal_summary')
    .select('meal_id, meal_name, meal_stock, chosen')
    .eq('event_id', eventId)
    .order('meal_id');
  if (error) throw error;
  if (data.length === 0) return [];

  const { data: reqs, error: reqError } = await supabase
    .from('meal_requirements')
    .select('meal_id, requirement_id')
    .in('meal_id', data.map((m) => m.meal_id));
  if (reqError) throw reqError;

  return data.map((m) => ({
    id: m.meal_id,
    name: m.meal_name,
    stock: m.meal_stock,
    chosen: m.chosen,
    remaining: Math.max(0, m.meal_stock - m.chosen),
    satisfies: reqs.filter((r) => r.meal_id === m.meal_id).map((r) => r.requirement_id).sort((a, b) => a - b),
  }));
}

// Check an attendee in or out. Returns { checkedInAt } (null when checking out), or null if they are not
// registered for that event. Safe to repeat: checking in someone who is already in keeps their first arrival time.
export async function setAttendance(eventId, attendeeId, attended) {
  if (!attended) {
    const { data, error } = await supabase
      .from('event_attendees')
      .update({ attended: false, checked_in_at: null })
      .eq('event_id', eventId)
      .eq('attendee_id', attendeeId)
      .select('attendee_id');
    if (error) throw error;
    return data.length ? { checkedInAt: null } : null;
  }

  const { data, error } = await supabase
    .from('event_attendees')
    .update({ attended: true, checked_in_at: new Date().toISOString() })
    .eq('event_id', eventId)
    .eq('attendee_id', attendeeId)
    .eq('attended', false) // only change people who are not already in
    .select('checked_in_at');
  if (error) throw error;
  if (data.length) return { checkedInAt: data[0].checked_in_at };

  // nothing changed: either already checked in (fine) or not registered at all
  const { data: existing, error: lookupError } = await supabase
    .from('event_attendees')
    .select('checked_in_at')
    .eq('event_id', eventId)
    .eq('attendee_id', attendeeId)
    .maybeSingle();
  if (lookupError) throw lookupError;
  return existing ? { checkedInAt: existing.checked_in_at } : null;
}

// What the database function raises -> what the person sees. [HTTP status, message]
const WALK_IN_ERRORS = {
  EVENT_NOT_FOUND: [404, 'Event not found'],
  NAME_REQUIRED: [400, "Enter the person's name"],
  ATTENDEE_NOT_FOUND: [404, 'That person was not found'],
  BAD_REQUIREMENT: [400, 'Unknown dietary requirement'],
  ALREADY_REGISTERED: [409, 'This person is already registered for this event. Find them in the list and check them in.'],
  MEAL_NOT_ON_MENU: [409, "That meal is not on this event's menu"],
  MEAL_UNSUITABLE: [409, "That meal does not suit this person's dietary requirements"],
  MEAL_SOLD_OUT: [409, 'That meal has run out. Choose another meal.'],
};

// Register a walk-in and check them in, in one step (see register_walk_in in server/db/checkin.sql).
// Returns { attendee, registered, capacity, overCapacity }.
export async function addWalkIn(eventId, { name, attendeeId, mealId, requirementIds }) {
  const { data, error } = await supabase.rpc('register_walk_in', {
    p_event_id: eventId,
    p_name: name,
    p_attendee_id: attendeeId,
    p_meal_id: mealId,
    p_requirement_ids: requirementIds,
  });
  if (error) {
    const known = WALK_IN_ERRORS[error.message];
    if (known) throw new HttpError(known[0], known[1]);
    throw error;
  }
  return {
    attendee: await getEventAttendee(eventId, data.attendeeId),
    registered: data.registered,
    capacity: data.capacity,
    overCapacity: data.overCapacity,
  };
}

// ---- creating, editing and removing events -------------------------------------------------------------

// Finished events feed the reports, so they are read-only. Flip this if that is ever wanted.
const FINISHED_EVENTS_EDITABLE = false;
const MAX_EVENT_HOURS = 24;

async function getEventRow(id) {
  const { data, error } = await supabase
    .from('events')
    .select('event_id, name, location_id, event_start_datetime, event_end_datetime, capacity, predicted_attendance, volunteers_needed')
    .eq('event_id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function loadVenue(locationId) {
  const { data, error } = await supabase
    .from('location')
    .select('location_id, location_venue_name, active')
    .eq('location_id', locationId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function assertVenueUsable(locationId) {
  const venue = await loadVenue(locationId);
  if (!venue) throw new HttpError(400, 'That venue does not exist. Choose one from the venues list.');
  if (!venue.active) throw new HttpError(409, `${venue.location_venue_name} has been retired, so it cannot be used for events. Choose another venue.`);
}

function assertSensible({ start, end, capacity, predicted }) {
  const ms = Date.parse(end) - Date.parse(start);
  if (ms <= 0) throw new HttpError(400, 'The end time must be after the start time');
  if (ms > MAX_EVENT_HOURS * 3600 * 1000) throw new HttpError(400, `An event cannot last more than ${MAX_EVENT_HOURS} hours`);
  if (predicted > capacity) throw new HttpError(400, 'Predicted attendance cannot be more than capacity');
}

// Other events at the same venue that overlap this time. A warning for the screen, never a hard error.
async function overlapWarnings({ locationId, start, end, exceptId = null }) {
  let q = supabase
    .from('events')
    .select('event_id, name, event_start_datetime, event_end_datetime')
    .eq('location_id', locationId)
    .lt('event_start_datetime', end)
    .gt('event_end_datetime', start)
    .order('event_start_datetime');
  if (exceptId) q = q.neq('event_id', exceptId);
  const { data, error } = await q;
  if (error) throw error;
  return data.map(
    (o) => `"${o.name}" is already at this venue from ${formatUk(o.event_start_datetime)} to ${formatUkTime(o.event_end_datetime)}.`
  );
}

// Create an event. Returns { event, warnings }.
export async function createEvent(input) {
  assertSensible(input);
  await assertVenueUsable(input.locationId);
  const warnings = await overlapWarnings(input);

  const { data, error } = await supabase
    .from('events')
    .insert({
      name: input.name,
      location_id: input.locationId,
      event_start_datetime: input.start,
      event_end_datetime: input.end,
      capacity: input.capacity,
      predicted_attendance: input.predicted,
      volunteers_needed: input.volunteersNeeded,
    })
    .select('event_id')
    .single();
  if (error) throw error;
  return { event: await getEvent(data.event_id), warnings };
}

// Change any of name, venue, start, end, capacity, predicted, volunteersNeeded.
// Returns { event, warnings }, or null if the event does not exist.
export async function updateEvent(id, fields) {
  const row = await getEventRow(id);
  if (!row) return null;
  if (!FINISHED_EVENTS_EDITABLE && Date.parse(row.event_end_datetime) < Date.now()) {
    throw new HttpError(409, 'This event has finished, so it cannot be edited.');
  }

  const merged = {
    name: fields.name ?? row.name,
    locationId: fields.locationId ?? row.location_id,
    start: fields.start ?? row.event_start_datetime,
    end: fields.end ?? row.event_end_datetime,
    capacity: fields.capacity ?? row.capacity,
    predicted: fields.predicted ?? row.predicted_attendance,
    volunteersNeeded: fields.volunteersNeeded ?? row.volunteers_needed,
  };
  assertSensible(merged);
  if (fields.locationId !== undefined && fields.locationId !== row.location_id) await assertVenueUsable(fields.locationId);

  if (fields.capacity !== undefined) {
    const { count, error } = await supabase.from('event_attendees').select('*', { count: 'exact', head: true }).eq('event_id', id);
    if (error) throw error;
    if (merged.capacity < count) {
      throw new HttpError(409, `${count} ${count === 1 ? 'person is' : 'people are'} already registered, so capacity cannot be lower than ${count}.`);
    }
  }

  const { error } = await supabase
    .from('events')
    .update({
      name: merged.name,
      location_id: merged.locationId,
      event_start_datetime: merged.start,
      event_end_datetime: merged.end,
      capacity: merged.capacity,
      predicted_attendance: merged.predicted,
      volunteers_needed: merged.volunteersNeeded,
    })
    .eq('event_id', id);
  if (error) throw error;

  const warnings = await overlapWarnings({ ...merged, exceptId: id });
  return { event: await getEvent(id), warnings };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const joinList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0]);

// Delete an event only if nothing hangs off it. Returns true, or null if it does not exist.
export async function removeEvent(id) {
  if (!(await getEventRow(id))) return null;

  const count = async (table) => {
    const { count: n, error } = await supabase.from(table).select('*', { count: 'exact', head: true }).eq('event_id', id);
    if (error) throw error;
    return n;
  };
  const [registrations, volunteers, meals] = await Promise.all([count('event_attendees'), count('event_volunteers'), count('event_meals')]);
  const parts = [];
  if (registrations) parts.push(plural(registrations, 'registration'));
  if (volunteers) parts.push(plural(volunteers, 'volunteer'));
  if (meals) parts.push('a menu');
  if (parts.length) throw new HttpError(409, `This event cannot be deleted because it has ${joinList(parts)}.`);

  const { error } = await supabase.from('events').delete().eq('event_id', id);
  if (error?.code === '23503') throw new HttpError(409, 'This event cannot be deleted because something was just added to it.');
  if (error) throw error;
  return true;
}

// Suggested figures for a new event, from history: the last 4 events with the same name at the venue, else the
// venue's last 8 events. Returns { basis, basedOn, rough, capacity, predicted, volunteersNeeded, message }.
export async function suggestEventFigures({ locationId, name, capacity }) {
  const venue = await loadVenue(locationId);
  if (!venue) throw new HttpError(404, 'Venue not found');

  const history = async (limit, seriesName) => {
    let q = supabase
      .from('event_summary')
      .select('capacity, attended, volunteers_needed')
      .eq('location_id', locationId)
      .lt('event_end_datetime', new Date().toISOString())
      .gt('attended', 0)
      .order('event_start_datetime', { ascending: false })
      .limit(limit);
    if (seriesName) q = q.eq('name', seriesName);
    const { data, error } = await q;
    if (error) throw error;
    return data;
  };

  let basis = 'none';
  let rows = [];
  if (name) {
    rows = await history(4, name);
    if (rows.length) basis = 'series';
  }
  if (!rows.length) {
    rows = await history(8, null);
    if (rows.length) basis = 'venue';
  }
  if (!rows.length) {
    return {
      basis: 'none', basedOn: 0, rough: true, capacity: null, predicted: null, volunteersNeeded: null,
      message: `There is no history at ${venue.location_venue_name} yet, so there is nothing to suggest. Enter your own figures.`,
    };
  }

  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const suggestedCapacity = rows[0].capacity; // the most recent event's
  const cap = capacity ?? suggestedCapacity;
  return {
    basis,
    basedOn: rows.length,
    rough: rows.length < 3,
    capacity: suggestedCapacity,
    predicted: Math.min(cap, Math.round(mean(rows.map((r) => r.attended / r.capacity)) * cap)),
    volunteersNeeded: Math.round(mean(rows.map((r) => r.volunteers_needed))),
    message:
      basis === 'series'
        ? `Based on the last ${plural(rows.length, 'event')} called "${name}" at this venue.`
        : `${name ? `No events called "${name}" here yet, so this is` : 'This is'} based on the last ${plural(rows.length, 'event')} at this venue.`,
  };
}
