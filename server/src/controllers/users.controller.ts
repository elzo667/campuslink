import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { notFound } from '../lib/errors.js';
import { currentUserId } from '../middleware/auth.js';
import { PUBLIC_USER_SELECT } from '../services/auth.service.js';
import { publicationInclude, toDto } from '../services/publications.service.js';
import { idParam } from '../validators/common.js';
import { updateProfileSchema } from '../validators/users.js';

// GET /api/users/:id — profil public + publications. Le courriel n'est jamais exposé : on se contacte par la messagerie.
export async function getUser(req: Request, res: Response) {
  const me = currentUserId(req);
  const userId = idParam.parse(req.params.id);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, nom: true, programme: true, competences: true, bio: true, nouveauArrivant: true, photoUrl: true, creeLe: true },
  });
  if (!user) throw notFound('Utilisateur introuvable.');
  const rows = await prisma.publication.findMany({
    where: { auteurId: userId },
    include: publicationInclude(me),
    orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
    take: 50,
  });
  res.json({ user, publications: rows.map(toDto) });
}

// PUT /api/users/me — seuls les champs envoyés changent ; une chaîne vide efface la valeur.
export async function updateMe(req: Request, res: Response) {
  const body = updateProfileSchema.parse(req.body);
  const blankToNull = (v: string | undefined) => (v === undefined ? undefined : v === '' ? null : v);
  const user = await prisma.user.update({
    where: { id: currentUserId(req) },
    data: {
      nom: body.nom,
      programme: blankToNull(body.programme),
      competences: blankToNull(body.competences),
      bio: blankToNull(body.bio),
      nouveauArrivant: body.nouveauArrivant,
      photoUrl: blankToNull(body.photoUrl),
    },
    select: PUBLIC_USER_SELECT,
  });
  res.json({ user });
}
