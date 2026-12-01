// Forecast for upcoming events: how many people, which meals, which dietary needs.
// It is deliberately simple (averages of recent history) so we can explain it and defend it in the write-up.
// The history comes from the forecast_* views in server/db/reports.sql.
import { supabase } from '../supabase.js';
import { fetchAll } from './db.js';

const FALLBACK_FILL = 0.6; // attended / capacity, only used if a venue has no history at all
const FALLBACK_SHOW = 0.775; // attended / registered, same
const MIN_VENUE_MEAL_SAMPLES = 100; // fewer meal choices than this at a venue and we use every venue's habits instead
const DEFAULT_MODEL_ERROR = 0.15; // used until there is enough history to measure the real one

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const pct1 = (x) => Math.round(x * 1000) / 10;

export const METHOD = {
  attendance:
    "Average attended/capacity of the last 4 events of the same series at the venue (or the venue's last 8 events), times this event's capacity. Range = that +/- the model's recent average error.",
  registrations:
    "Expected attendance divided by the venue's recent show rate, never fewer than the registrations already made, never more than capacity.",
  meals:
    "The venue's meal choices in the same season over the last 24 months, rescaled to the meals on this event's menu (all meals if no menu is planned yet).",
  dietary: "The venue's share of registrations carrying each requirement over the last 12 months.",
};

// How wrong the model has been lately, as a fraction (0.12 = 12%). Averages the last 4 quarters,
// counting the quarters with more events for more.
function recentModelError(quarters) {
  const rows = quarters.filter((q) => q.model_mape != null);
  const events = rows.reduce((n, q) => n + q.events, 0);
  if (events === 0) return DEFAULT_MODEL_ERROR;
  const weighted = rows.reduce((sum, q) => sum + q.model_mape * q.events, 0);
  return weighted / events / 100;
}

// Menus that are already planned: eventId -> (mealId -> portions prepared)
function groupMenus(menuRows) {
  const menus = new Map();
  for (const m of menuRows) {
    if (!menus.has(m.event_id)) menus.set(m.event_id, new Map());
    menus.get(m.event_id).set(m.meal_id, m.meal_stock);
  }
  return menus;
}

// How often each meal gets picked, per venue and season, and across all venues per season (the fallback).
// Each entry is { total, byMeal }, where byMeal maps a meal id to how many times it was chosen.
function mealHabits(rows) {
  const atVenue = new Map(); // keyed `${venueId}|${season}`
  const anywhere = new Map(); // keyed by season
  const add = (map, key, mealId, n) => {
    const habit = map.get(key) ?? { total: 0, byMeal: new Map() };
    habit.total += n;
    habit.byMeal.set(mealId, (habit.byMeal.get(mealId) ?? 0) + n);
    map.set(key, habit);
  };
  for (const r of rows) {
    add(atVenue, `${r.location_id}|${r.season}`, r.meal_id, r.chosen);
    add(anywhere, r.season, r.meal_id, r.chosen);
  }
  return { atVenue, anywhere };
}

// Share of registrations with each dietary requirement: per venue, plus an overall version for venues with no history.
function dietHabits(rows) {
  const byVenue = new Map(); // venueId -> [{ id, name, share }]
  const perRequirement = new Map(); // requirementId -> { id, name, registered } across every venue
  const peoplePerVenue = new Map(); // venueId -> everyone registered there

  for (const r of rows) {
    if (!byVenue.has(r.location_id)) byVenue.set(r.location_id, []);
    byVenue.get(r.location_id).push({ id: r.requirement_id, name: r.requirement_name, share: Number(r.share) });

    peoplePerVenue.set(r.location_id, r.total);
    const req = perRequirement.get(r.requirement_id) ?? { id: r.requirement_id, name: r.requirement_name, registered: 0 };
    req.registered += r.registered;
    perRequirement.set(r.requirement_id, req);
  }

  const everyone = [...peoplePerVenue.values()].reduce((a, b) => a + b, 0);
  const overall = [...perRequirement.values()].map((req) => ({
    id: req.id,
    name: req.name,
    share: everyone ? req.registered / everyone : 0,
  }));
  return { byVenue, overall };
}

// Everything the forecast needs apart from the events themselves.
export async function loadForecastContext(eventIds) {
  const [menuRes, mealsRes, mealShares, dietShares, accuracyRes] = await Promise.all([
    supabase.from('event_meals').select('event_id, meal_id, meal_stock').in('event_id', eventIds),
    supabase.from('meals').select('meal_id, meal_name').order('meal_id'),
    fetchAll('forecast_venue_meal_share', '*', { orderBy: ['location_id', 'season', 'meal_id'] }),
    fetchAll('forecast_venue_dietary_share', '*', { orderBy: ['location_id', 'requirement_id'] }),
    supabase.from('report_forecast_accuracy_quarterly').select('events, model_mape').order('quarter', { ascending: false }).limit(4),
  ]);
  for (const res of [menuRes, mealsRes, accuracyRes]) if (res.error) throw res.error;

  return {
    menus: groupMenus(menuRes.data),
    mealName: new Map(mealsRes.data.map((m) => [m.meal_id, m.meal_name])),
    mealHabits: mealHabits(mealShares),
    dietHabits: dietHabits(dietShares),
    modelError: recentModelError(accuracyRes.data),
  };
}

// How many people we expect to register and to actually turn up.
function expectedPeople(e) {
  const fill = Number(e.series_fill ?? e.venue_fill ?? FALLBACK_FILL);
  const show = Number(e.venue_show_rate ?? FALLBACK_SHOW);
  const cap = e.capacity;

  const attended = clamp(Math.round(fill * cap), 0, cap);
  const registered = clamp(Math.max(Math.round(attended / show), e.registered_now), 0, cap);
  return { registered, attended: Math.min(attended, registered) };
}

// Expected demand for each meal. Uses the planned menu if there is one, otherwise every meal.
function expectedMeals(e, ctx, people) {
  const menu = ctx.menus.get(e.event_id) ?? null;
  const venueHabit = ctx.mealHabits.atVenue.get(`${e.location_id}|${e.season}`);
  const habits = venueHabit && venueHabit.total >= MIN_VENUE_MEAL_SAMPLES ? venueHabit : ctx.mealHabits.anywhere.get(e.season);

  const mealIds = menu ? [...menu.keys()] : [...ctx.mealName.keys()];
  const weights = mealIds.map((id) => habits?.byMeal.get(id) ?? 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  return mealIds
    .map((id, i) => {
      const share = totalWeight > 0 ? weights[i] / totalWeight : 1 / mealIds.length;
      const expectedChosen = Math.round(people.registered * share);
      const stock = menu ? menu.get(id) : null;
      return {
        mealId: id,
        name: ctx.mealName.get(id),
        share: pct1(share),
        expectedChosen, // people expected to book this meal
        expectedEaten: Math.round(people.attended * share), // people expected to actually eat it
        stock, // portions prepared (null until the menu is planned)
        shortfall: stock != null && expectedChosen > stock, // true = likely to run out
      };
    })
    .sort((a, b) => b.expectedChosen - a.expectedChosen);
}

// Expected number of registered people with each dietary requirement.
function expectedDietary(e, ctx, registered) {
  const shares = ctx.dietHabits.byVenue.get(e.location_id) ?? ctx.dietHabits.overall;
  return shares
    .map((d) => ({ requirementId: d.id, name: d.name, share: pct1(d.share), expectedRegistered: Math.round(registered * d.share) }))
    .filter((d) => d.expectedRegistered > 0)
    .sort((a, b) => b.expectedRegistered - a.expectedRegistered);
}

// The forecast for one event (a row of forecast_inputs).
export function forecastEvent(e, ctx) {
  const people = expectedPeople(e);
  const error = ctx.modelError;

  return {
    event: {
      id: e.event_id,
      name: e.name,
      start: e.event_start_datetime,
      end: e.event_end_datetime,
      location: { id: e.location_id, name: e.location_venue_name, city: e.location_city },
      capacity: e.capacity,
      registeredNow: e.registered_now,
      staffPredicted: e.predicted_attendance,
      volunteers: { needed: e.volunteers_needed, booked: e.volunteers_booked },
      menuPlanned: ctx.menus.has(e.event_id),
    },
    forecast: {
      attended: people.attended,
      attendedRange: [Math.round(people.attended * (1 - error)), Math.min(e.capacity, Math.round(people.attended * (1 + error)))],
      registered: people.registered,
      meals: expectedMeals(e, ctx, people),
      dietary: expectedDietary(e, ctx, people.registered),
    },
  };
}

// Forecasts for the next few events that have not finished yet.
export async function getUpcomingForecast(limit = 10) {
  const { data: events, error } = await supabase
    .from('forecast_inputs')
    .select('*')
    .order('event_start_datetime', { ascending: true })
    .order('event_id', { ascending: true })
    .limit(limit);
  if (error) throw error;
  if (events.length === 0) return { method: METHOD, modelError: null, items: [] };

  const ctx = await loadForecastContext(events.map((e) => e.event_id));
  return { method: METHOD, modelError: pct1(ctx.modelError), items: events.map((e) => forecastEvent(e, ctx)) };
}
