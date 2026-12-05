import { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../lib/prisma.js';
import { escapeLike } from '../lib/sanitize.js';
import { forbidden, notFound } from '../lib/errors.js';
import { z } from 'zod';
import { metadataByType, parseMetadata, type ListQuery, type PubType } from '../validators/publications.js';

// Inclusions communes : auteur, compteurs et « aimé par moi ».
export const publicationInclude = (me: number) =>
  ({
    auteur: { select: { id: true, nom: true, photoUrl: true } },
    _count: { select: { likes: true, comments: true } },
    likes: { where: { auteurId: me }, select: { id: true }, take: 1 },
  }) satisfies Prisma.PublicationInclude;

type PublicationRow = Prisma.PublicationGetPayload<{ include: ReturnType<typeof publicationInclude> }>;

export function toDto(row: PublicationRow) {
  return {
    id: row.id,
    auteurId: row.auteurId,
    type: row.type,
    titre: row.titre,
    description: row.description,
    metadata: row.metadata as Record<string, unknown>,
    creeLe: row.creeLe,
    auteur: row.auteur,
    likesCount: row._count.likes,
    commentsCount: row._count.comments,
    likedByMe: row.likes.length > 0,
  };
}
export type PublicationDto = ReturnType<typeof toDto>;

async function findOrThrow(me: number, id: number) {
  const row = await prisma.publication.findUnique({ where: { id }, include: publicationInclude(me) });
  if (!row) throw notFound('Publication introuvable.');
  return row;
}

async function idsByLocalisation(term: string): Promise<number[]> {
  const pattern = `%${escapeLike(term)}%`;
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    SELECT id FROM publications
    WHERE metadata->>'localisation' ILIKE ${pattern} OR metadata->>'lieu' ILIKE ${pattern}`;
  return rows.map((r) => r.id);
}

export async function list(me: number, query: ListQuery) {
  const and: Prisma.PublicationWhereInput[] = [];
  if (query.type) and.push({ type: query.type });

  // Chaque mot doit figurer dans le titre OU la description (« vélo hybride » trouve « hybride … vélo »).
  if (query.q) {
    for (const word of query.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
      and.push({
        OR: [
          { titre: { contains: escapeLike(word), mode: 'insensitive' } },
          { description: { contains: escapeLike(word), mode: 'insensitive' } },
        ],
      });
    }
  }
  if (query.prixMin !== undefined) and.push({ metadata: { path: ['prix'], gte: query.prixMin } });
  if (query.prixMax !== undefined) and.push({ metadata: { path: ['prix'], lte: query.prixMax } });
  if (query.localisation) and.push({ id: { in: await idsByLocalisation(query.localisation) } });

  const where: Prisma.PublicationWhereInput = and.length ? { AND: and } : {};
  const [rows, total] = await prisma.$transaction([
    prisma.publication.findMany({
      where,
      include: publicationInclude(me),
      orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.publication.count({ where }),
  ]);
  return {
    items: rows.map(toDto),
    total,
    page: query.page,
    limit: query.limit,
    hasMore: query.page * query.limit < total,
  };
}

export async function getOne(me: number, id: number) {
  return toDto(await findOrThrow(me, id));
}

export async function create(
  me: number,
  input: { type: PubType; titre: string; description: string; metadata: Record<string, unknown> },
) {
  const row = await prisma.publication.create({
    data: {
      auteurId: me,
      type: input.type,
      titre: input.titre,
      description: input.description,
      metadata: input.metadata as Prisma.InputJsonObject,
    },
    include: publicationInclude(me),
  });
  return toDto(row);
}

export async function update(
  me: number,
  id: number,
  input: { titre?: string; description?: string; metadata?: Record<string, unknown> },
) {
  const existing = await prisma.publication.findUnique({ where: { id }, select: { auteurId: true, type: true } });
  if (!existing) throw notFound('Publication introuvable.');
  if (existing.auteurId !== me) throw forbidden("Seul l'auteur peut modifier cette publication.");

  // Les métadonnées sont revalidées selon le type (qui ne change jamais).
  let metadata: Record<string, unknown> | undefined;
  if (input.metadata !== undefined) {
    const parsed = z
      .object({ m: z.unknown() })
      .transform((v, ctx) => parseMetadata(existing.type, v.m, ctx))
      .parse({ m: input.metadata });
    metadata = parsed;
  }
  const row = await prisma.publication.update({
    where: { id },
    data: {
      ...(input.titre !== undefined ? { titre: input.titre } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(metadata !== undefined ? { metadata: metadata as Prisma.InputJsonObject } : {}),
    },
    include: publicationInclude(me),
  });
  return toDto(row);
}

export async function remove(me: number, id: number): Promise<void> {
  const existing = await prisma.publication.findUnique({ where: { id }, select: { auteurId: true } });
  if (!existing) throw notFound('Publication introuvable.');
  if (existing.auteurId !== me) throw forbidden("Seul l'auteur peut supprimer cette publication.");
  await prisma.publication.delete({ where: { id } });
}

async function assertExists(id: number): Promise<void> {
  const found = await prisma.publication.findUnique({ where: { id }, select: { id: true } });
  if (!found) throw notFound('Publication introuvable.');
}

// Bascule : « j'aime » si absent, retrait si présent. Transaction pour un compteur cohérent.
export async function toggleLike(me: number, id: number) {
  await assertExists(id);
  return prisma.$transaction(async (tx) => {
    const key = { publicationId_auteurId: { publicationId: id, auteurId: me } };
    const existing = await tx.like.findUnique({ where: key });
    if (existing) await tx.like.delete({ where: key });
    else await tx.like.create({ data: { publicationId: id, auteurId: me } });
    const likesCount = await tx.like.count({ where: { publicationId: id } });
    return { liked: !existing, likesCount };
  });
}

const commentSelect = { id: true, contenu: true, creeLe: true, auteurId: true, auteur: { select: { id: true, nom: true, photoUrl: true } } } as const;

export async function listComments(id: number) {
  await assertExists(id);
  return prisma.comment.findMany({
    where: { publicationId: id },
    select: commentSelect,
    orderBy: [{ creeLe: 'asc' }, { id: 'asc' }],
    take: 200,
  });
}

export async function addComment(me: number, id: number, contenu: string) {
  await assertExists(id);
  return prisma.comment.create({ data: { publicationId: id, auteurId: me, contenu }, select: commentSelect });
}

// Exporté pour les tests et le service IA.
export { metadataByType };
