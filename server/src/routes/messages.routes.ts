import { Router } from 'express';
import * as c from '../controllers/messages.controller.js';
import { asyncHandler as h } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/conversations', h(c.listConversations)); // avant '/:userId'
router.get('/unread-count', h(c.unreadCount));
router.get('/:userId', h(c.getConversation));
router.post('/', h(c.sendMessage));
export default router;
