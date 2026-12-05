import { randomBytes } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { forbidden } from '../lib/errors.js';
import { safeEqual } from '../lib/tokens.js';
import { cookieOptions, SESSION_MAX_AGE_MS } from './auth.js';

// Protection CSRF par « double soumission » : le jeton est dans un cookie httpOnly ET renvoyé
// dans le corps de GET /api/csrf ; le client le recopie dans l'en-tête X-CSRF-Token.
// Un site tiers ne peut ni lire la réponse (CORS) ni forger l'en-tête.
export const CSRF_COOKIE = 'cl_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function issueCsrf(_req: Request, res: Response): void {
  const token = randomBytes(32).toString('hex');
  res.cookie(CSRF_COOKIE, token, { ...cookieOptions(), maxAge: SESSION_MAX_AGE_MS });
  res.json({ csrfToken: token });
}

export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookie = req.cookies?.[CSRF_COOKIE] as string | undefined;
  const header = req.get('x-csrf-token');
  if (!cookie || !header || !safeEqual(cookie, header)) {
    throw forbidden('Jeton CSRF manquant ou invalide. Recharge la page.', 'CSRF_INVALID');
  }
  next();
}
