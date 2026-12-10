import { Router } from 'express';
import { parseRange, parsePaging } from '../lib/params.js';
import { getReportSummary, getNextEvents } from '../queries/reports.js';

const router = Router();

// GET /api/reports/summary?range=1m|6m|12m|all  (the last 12 months by default)
// The headline numbers and the history charts for finished events.
router.get('/summary', async (req, res) => {
  res.json(await getReportSummary(parseRange(req.query)));
});

// GET /api/reports/next-events?limit=8  meals needed for the next events, against the portions planned
router.get('/next-events', async (req, res) => {
  const { limit } = parsePaging(req.query, { defaultLimit: 8, maxLimit: 20 });
  res.json(await getNextEvents(limit));
});

export default router;
