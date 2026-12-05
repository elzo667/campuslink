import { Router } from 'express';
import * as c from '../controllers/publications.controller.js';
import { asyncHandler as h } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', h(c.list));
router.post('/', h(c.create));
router.get('/:id', h(c.getOne));
router.put('/:id', h(c.update));
router.delete('/:id', h(c.remove));
router.get('/:id/comments', h(c.listComments));
router.post('/:id/comments', h(c.addComment));
router.post('/:id/likes', h(c.toggleLike));
export default router;
