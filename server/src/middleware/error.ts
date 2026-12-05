import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Route introuvable.' });
}

// Gestion centralisée des erreurs : aucun détail technique n'est exposé au client.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ champ: i.path.join('.'), message: i.message }));
    res.status(400).json({ error: err.issues[0]?.message ?? 'Données invalides.', details });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, ...(err.code ? { code: err.code } : {}) });
    return;
  }
  const e = err as { type?: string; code?: string; status?: number };
  if (e?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'JSON invalide.' });
    return;
  }
  if (e?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Requête trop volumineuse.' });
    return;
  }
  // Erreurs Prisma connues : contrainte unique, enregistrement absent.
  if (e?.code === 'P2002') {
    res.status(409).json({ error: 'Cette valeur existe déjà.' });
    return;
  }
  if (e?.code === 'P2025') {
    res.status(404).json({ error: 'Ressource introuvable.' });
    return;
  }
  if (!env.isTest) console.error(err);
  res.status(500).json({ error: 'Erreur serveur. Réessaie plus tard.' });
}
