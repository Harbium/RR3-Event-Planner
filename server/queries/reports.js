// The report figures. Everything is worked out from three views that summarise each event
// (event_summary, event_meal_summary, event_dietary_demand) and added up here. See docs/REPORTS.md.
import { DateTime } from 'luxon';
import { fetchAll } from './db.js';

const TZ = 'Europe/London';

// How far back each range goes, in months. 'all' has no start.
const RANGE_MONTHS = { '1m': 1, '6m': 6, '12m': 12, all: null };

// A venue needs at least this many meal bookings in the last year before its own habits are used for a forecast.
const MIN_VENUE_BOOKINGS = 50;

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const percent = (part, whole) => (whole > 0 ? Math.round((1000 * part) / whole) / 10 : null);

// ---- History: the headline numbers and the charts for a range ------------------------------------------

export async function getReportSummary(range) {
  const now = DateTime.now().setZone(TZ);
  const months = RANGE_MONTHS[range];
  const from = months ? now.minus({ months }).toUTC().toISO() : undefined;

  const started = await fetchAll(
    'event_summary',
    'event_id, event_start_datetime, event_end_datetime, registered, attended, volunteers_needed, volunteers_booked',
    { orderBy: ['event_start_datetime', 'event_id'], dateColumn: 'event_start_datetime', from },
  );
  const events = started.filter((e) => Date.parse(e.event_end_datetime) < now.toMillis()); // finished events only

  // An event with people registered but nobody checked in almost certainly had its check-in forgotten. It would read
  // as 100% waste and a 0% show rate, so it is left out of the attendance and food figures (it still counts as held).
  const counted = events.filter((e) => e.attended > 0 || e.registered === 0);
  const countedIds = new Set(counted.map((e) => e.event_id));
  const eventIds = new Set(events.map((e) => e.event_id));

  const meals = (await fetchAll('event_meal_summary', 'event_id, meal_id, meal_name, meal_stock, chosen, eaten', { orderBy: ['event_id', 'meal_id'] }))
    .filter((m) => countedIds.has(m.event_id));
  const dietary = (await fetchAll('event_dietary_demand', 'event_id, requirement_id, requirement_name, registered', { orderBy: ['event_id', 'requirement_id'] }))
    .filter((d) => eventIds.has(d.event_id));

  // The time charts go by week for the last month, and by month otherwise.
  const by = range === '1m' ? 'week' : 'month';
  const periodOf = new Map(counted.map((e) => [e.event_id, DateTime.fromISO(e.event_start_datetime, { zone: TZ }).startOf(by).toISODate()]));
  const periods = new Map();
  const periodFor = (eventId) => {
    const key = periodOf.get(eventId);
    if (!periods.has(key)) periods.set(key, { period: key, registered: 0, attended: 0, prepared: 0, booked: 0, eaten: 0 });
    return periods.get(key);
  };
  for (const e of counted) {
    const p = periodFor(e.event_id);
    p.registered += e.registered;
    p.attended += e.attended;
  }
  for (const m of meals) {
    const p = periodFor(m.event_id);
    p.prepared += m.meal_stock;
    p.booked += m.chosen;
    p.eaten += m.eaten;
  }

  const byMeal = new Map();
  for (const m of meals) {
    const row = byMeal.get(m.meal_name) ?? { meal: m.meal_name, prepared: 0, booked: 0, eaten: 0 };
    row.prepared += m.meal_stock;
    row.booked += m.chosen;
    row.eaten += m.eaten;
    byMeal.set(m.meal_name, row);
  }

  const needs = new Map();
  for (const d of dietary) needs.set(d.requirement_name, (needs.get(d.requirement_name) ?? 0) + d.registered);
  const registrations = sum(events, 'registered');

  const prepared = sum(meals, 'meal_stock');
  const eaten = sum(meals, 'eaten');
  const needVolunteers = events.filter((e) => e.volunteers_needed > 0);

  return {
    range,
    by,
    headline: {
      eventsHeld: events.length,
      peopleAttended: sum(counted, 'attended'),
      showRate: percent(sum(counted, 'attended'), sum(counted, 'registered')),
      foodWaste: percent(prepared - eaten, prepared),
      fullyStaffed: percent(needVolunteers.filter((e) => e.volunteers_booked >= e.volunteers_needed).length, needVolunteers.length),
      checkInMissing: events.length - counted.length,
    },
    overTime: [...periods.values()].sort((a, b) => a.period.localeCompare(b.period)),
    byMeal: [...byMeal.values()]
      .map((m) => ({ ...m, unused: m.prepared - m.eaten, wastePct: percent(m.prepared - m.eaten, m.prepared) }))
      .sort((a, b) => b.unused - a.unused),
    dietary: [...needs.entries()]
      .map(([requirement, registered]) => ({ requirement, registered, share: percent(registered, registrations) }))
      .sort((a, b) => b.registered - a.registered),
  };
}

// ---- The next events: meals needed against the portions planned --------------------------------------------

// Expected people is the prediction the organiser confirmed for the event (the event form suggests it from past
// events). Each dish's share comes from what people booked at this venue over the last 12 months, or at all venues
// if the venue has little history, counting only the dishes on this event's menu.
export async function getNextEvents(limit) {
  const now = DateTime.now().setZone(TZ);
  const events = await fetchAll(
    'event_summary',
    'event_id, name, location_id, location_venue_name, event_start_datetime, event_end_datetime, predicted_attendance, registered',
    { orderBy: ['event_start_datetime', 'event_id'], dateColumn: 'event_start_datetime', from: now.minus({ months: 12 }).toUTC().toISO() },
  );
  const past = events.filter((e) => Date.parse(e.event_end_datetime) < now.toMillis());
  const next = events.filter((e) => Date.parse(e.event_start_datetime) > now.toMillis()).slice(0, limit);

  const meals = await fetchAll('event_meal_summary', 'event_id, meal_id, meal_name, meal_stock, chosen', { orderBy: ['event_id', 'meal_id'] });

  // Meal bookings over the last 12 months, at each venue and at all venues.
  const venueOf = new Map(past.map((e) => [e.event_id, e.location_id]));
  const atVenue = new Map();
  const everywhere = new Map();
  for (const m of meals) {
    const venue = venueOf.get(m.event_id);
    if (venue === undefined) continue;
    atVenue.set(`${venue}:${m.meal_id}`, (atVenue.get(`${venue}:${m.meal_id}`) ?? 0) + m.chosen);
    everywhere.set(m.meal_id, (everywhere.get(m.meal_id) ?? 0) + m.chosen);
  }

  const items = next.map((e) => {
    const menu = meals.filter((m) => m.event_id === e.event_id);
    const people = e.predicted_attendance ?? e.registered;
    const venueBookings = (m) => atVenue.get(`${e.location_id}:${m.meal_id}`) ?? 0;
    const useVenue = menu.reduce((total, m) => total + venueBookings(m), 0) >= MIN_VENUE_BOOKINGS;
    const bookings = (m) => (useVenue ? venueBookings(m) : everywhere.get(m.meal_id) ?? 0);
    const allBookings = menu.reduce((total, m) => total + bookings(m), 0);

    const dishes = menu.map((m) => ({
      meal: m.meal_name,
      expected: Math.round(people * (allBookings > 0 ? bookings(m) / allBookings : 1 / menu.length)),
      planned: m.meal_stock,
    }));
    return {
      id: e.event_id,
      name: e.name,
      start: e.event_start_datetime,
      venue: e.location_venue_name,
      expectedPeople: people,
      expectedMeals: menu.length ? sum(dishes, 'expected') : people,
      plannedPortions: menu.length ? sum(dishes, 'planned') : null,
      dishes,
      mayRunShort: dishes.filter((d) => d.expected > d.planned).map((d) => d.meal),
    };
  });
  return { items };
}
