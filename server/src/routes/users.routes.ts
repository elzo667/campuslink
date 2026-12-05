import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import { asyncHandler as h } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.put('/me', h(c.updateMe)); // avant '/:id'
router.get('/:id', h(c.getUser));
export default router;
