import { prisma } from '../lib/prisma.js';
import { badRequest, notFound } from '../lib/errors.js';

const userCard = { id: true, nom: true, photoUrl: true } as const;

export async function listConversations(me: number) {
  // Dernier message de chaque interlocuteur (DISTINCT ON), puis cartes utilisateur et non-lus.
  const last = await prisma.$queryRaw<{ autre_id: number; contenu: string; envoye_le: Date; expediteur_id: number }[]>`
    SELECT DISTINCT ON (autre_id) autre_id, contenu, envoye_le, expediteur_id
    FROM (
      SELECT CASE WHEN expediteur_id = ${me} THEN destinataire_id ELSE expediteur_id END AS autre_id,
             contenu, envoye_le, expediteur_id
      FROM messages
      WHERE expediteur_id = ${me} OR destinataire_id = ${me}
    ) m
    ORDER BY autre_id, envoye_le DESC`;
  if (last.length === 0) return [];

  const ids = last.map((l) => l.autre_id);
  const [users, unread] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids } }, select: userCard }),
    prisma.message.groupBy({
      by: ['expediteurId'],
      where: { destinataireId: me, luLe: null, expediteurId: { in: ids } },
      _count: { _all: true },
    }),
  ]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const unreadBy = new Map(unread.map((u) => [u.expediteurId, u._count._all]));

  return last
    .map((l) => ({
      interlocuteur: byId.get(l.autre_id)!,
      dernierMessage: l.contenu,
      envoyeLe: l.envoye_le,
      moiExpediteur: l.expediteur_id === me,
      nonLus: unreadBy.get(l.autre_id) ?? 0,
    }))
    .filter((c) => c.interlocuteur)
    .sort((a, b) => b.envoyeLe.getTime() - a.envoyeLe.getTime());
}

export async function unreadCount(me: number): Promise<number> {
  return prisma.message.count({ where: { destinataireId: me, luLe: null } });
}

// Ouvrir une conversation marque les messages reçus comme lus.
export async function getConversation(me: number, otherId: number) {
  const interlocuteur = await prisma.user.findUnique({ where: { id: otherId }, select: userCard });
  if (!interlocuteur) throw notFound('Utilisateur introuvable.');

  await prisma.message.updateMany({
    where: { expediteurId: otherId, destinataireId: me, luLe: null },
    data: { luLe: new Date() },
  });
  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { expediteurId: me, destinataireId: otherId },
        { expediteurId: otherId, destinataireId: me },
      ],
    },
    orderBy: [{ envoyeLe: 'asc' }, { id: 'asc' }],
    take: 500,
    select: {
      id: true,
      expediteurId: true,
      contenu: true,
      envoyeLe: true,
      luLe: true,
      publication: { select: { id: true, titre: true } },
    },
  });
  return { interlocuteur, messages };
}

export async function send(me: number, input: { destinataireId: number; publicationId?: number | null | undefined; contenu: string }) {
  if (input.destinataireId === me) throw badRequest("Tu ne peux pas t'écrire à toi-même.");
  const dest = await prisma.user.findUnique({ where: { id: input.destinataireId }, select: { id: true } });
  if (!dest) throw notFound('Destinataire introuvable.');
  if (input.publicationId) {
    const pub = await prisma.publication.findUnique({ where: { id: input.publicationId }, select: { id: true } });
    if (!pub) throw notFound('Publication introuvable.');
  }
  return prisma.message.create({
    data: {
      expediteurId: me,
      destinataireId: input.destinataireId,
      publicationId: input.publicationId ?? null,
      contenu: input.contenu,
    },
    select: { id: true, expediteurId: true, destinataireId: true, contenu: true, envoyeLe: true, luLe: true, publicationId: true },
  });
}
