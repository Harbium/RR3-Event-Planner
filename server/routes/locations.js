import { Router } from 'express';
import { parseStatus } from '../lib/params.js';
import { listVenues } from '../queries/locations.js';

const router = Router();

// GET /api/locations?status=active|retired|all  (active by default, which is what the event form offers)
router.get('/', async (req, res) => {
  res.json(await listVenues({ status: parseStatus(req.query, 'active') }));
});

export default router;
