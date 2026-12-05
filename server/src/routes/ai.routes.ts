import { Router } from 'express';
import * as c from '../controllers/ai.controller.js';
import { asyncHandler as h } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.post('/search', requireAuth, aiLimiter, h(c.search));
export default router;
