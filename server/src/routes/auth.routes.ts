import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { asyncHandler as h } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();
router.post('/register', authLimiter, h(c.register));
router.post('/login', authLimiter, h(c.login));
router.post('/logout', c.logout);
router.get('/me', requireAuth, h(c.me));
router.post('/verify-email', authLimiter, h(c.verifyEmail));
router.post('/resend-verification', authLimiter, h(c.resendVerification));
router.post('/forgot-password', authLimiter, h(c.forgotPassword));
router.post('/reset-password', authLimiter, h(c.resetPassword));
export default router;
