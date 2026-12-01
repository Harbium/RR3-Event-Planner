import { Router } from 'express';
import { listDietaryRequirements } from '../queries/attendees.js';

const router = Router();

// GET /api/dietary-requirements  the list for forms. It hardly ever changes, so the UI can cache it.
router.get('/dietary-requirements', async (req, res) => {
  res.json(await listDietaryRequirements());
});

export default router;
