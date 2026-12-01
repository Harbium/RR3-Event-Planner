import { Router } from 'express';
import { parseEventFilters, parseDateRange, parsePaging } from '../lib/params.js';
import { listEvents } from '../queries/events.js';
import {
  getOverview, getDietaryByEvent, getMonthly, getVenues, getForecastAccuracy, getMealsMonthly, getDietary,
} from '../queries/reports.js';
import { getUpcomingForecast } from '../queries/forecast.js';

const router = Router();

// Everything here is read-only, and "past" means the event has finished.
// The month-by-month endpoints take ?from=YYYY-MM-DD&to=YYYY-MM-DD to limit the range.

// GET /api/reports/overview
router.get('/overview', async (req, res) => {
  res.json(await getOverview());
});

// GET /api/reports/events  the events list, plus each event's dietary counts
router.get('/events', async (req, res) => {
  const filters = parseEventFilters(req.query, { defaultWhen: 'past', defaultLimit: 50, maxLimit: 100 });
  const { items, total } = await listEvents(filters);
  const dietary = await getDietaryByEvent(items.map((e) => e.id));
  res.json({ total, items: items.map((e) => ({ ...e, dietary: dietary[e.id] ?? {} })) });
});

// GET /api/reports/monthly
router.get('/monthly', async (req, res) => {
  res.json({ items: await getMonthly(parseDateRange(req.query)) });
});

// GET /api/reports/venues
router.get('/venues', async (req, res) => {
  res.json({ items: await getVenues() });
});

// GET /api/reports/forecast-accuracy
router.get('/forecast-accuracy', async (req, res) => {
  res.json({ items: await getForecastAccuracy() });
});

// GET /api/reports/meals
router.get('/meals', async (req, res) => {
  res.json({ items: await getMealsMonthly(parseDateRange(req.query)) });
});

// GET /api/reports/dietary
router.get('/dietary', async (req, res) => {
  res.json(await getDietary(parseDateRange(req.query)));
});

// GET /api/reports/forecast/upcoming?limit=10  expected attendance, meals and dietary needs for the next events
router.get('/forecast/upcoming', async (req, res) => {
  const { limit } = parsePaging(req.query, { defaultLimit: 10, maxLimit: 40 });
  res.json(await getUpcomingForecast(limit));
});

export default router;
