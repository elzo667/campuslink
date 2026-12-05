import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../lib/errors.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export const SESSION_COOKIE = 'cl_session';
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Cookie de session : inaccessible au JavaScript (httpOnly) donc non volable par XSS ;
// SameSite=Lax + jeton CSRF protègent contre les requêtes inter-sites.
export const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: env.isProd,
  path: '/',
});

export function signSession(userId: number): string {
  return jwt.sign({}, env.JWT_SECRET, { subject: String(userId), expiresIn: '7d' });
}

export function setSessionCookie(res: Response, userId: number): void {
  res.cookie(SESSION_COOKIE, signSession(userId), { ...cookieOptions(), maxAge: SESSION_MAX_AGE_MS });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (!token) throw unauthorized();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const id = Number(typeof payload === 'object' ? payload.sub : NaN);
    if (!Number.isInteger(id)) throw new Error('sub invalide');
    req.userId = id;
  } catch {
    throw unauthorized('Session expirée. Reconnecte-toi.', 'SESSION_EXPIRED');
  }
  next();
}

// À utiliser derrière requireAuth.
export function currentUserId(req: Request): number {
  if (req.userId === undefined) throw unauthorized();
  return req.userId;
}
