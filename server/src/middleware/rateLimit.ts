import type { Request } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';
import { env } from '../config/env.js';

export function createLimiter(opts: { windowMs: number; limit: number; message: string; perUser?: boolean; forceEnabled?: boolean }) {
  const options: Partial<Options> = {
    windowMs: opts.windowMs,
    limit: opts.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: opts.message, code: 'RATE_LIMITED' },
    skip: () => env.RATE_LIMIT_DISABLED && !opts.forceEnabled,
  };
  // Pour les routes authentifiées, on limite par utilisateur plutôt que par adresse IP.
  if (opts.perUser) options.keyGenerator = (req: Request) => `u${req.userId ?? 'anonyme'}`;
  return rateLimit(options);
}

// Limite générale de l'API (par IP).
export const globalLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 600, message: 'Trop de requêtes. Réessaie dans quelques minutes.' });
// Connexion / inscription / mot de passe : anti force brute.
export const authLimiter = createLimiter({ windowMs: 15 * 60 * 1000, limit: 30, message: 'Trop de tentatives. Réessaie dans quelques minutes.' });
// L'assistant IA appelle un service externe : 10 recherches par minute et par utilisateur.
export const aiLimiter = createLimiter({ windowMs: 60 * 1000, limit: 10, perUser: true, message: 'Trop de recherches IA. Patiente une minute.' });
