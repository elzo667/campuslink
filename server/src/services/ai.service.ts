import type { Prisma } from '../generated/prisma/client.js';
import { prisma } from '../lib/prisma.js';
import { escapeLike } from '../lib/sanitize.js';
import { getProviders, type AiProvider } from '../ai/providers.js';
import { buildUserPrompt, parseModelJson, SYSTEM_PROMPT } from '../ai/prompt.js';
import { parseQuestion, rank, type Candidate, type ParsedQuestion, type Ranked } from '../ai/local.js';
import { publicationInclude, toDto } from './publications.service.js';
import type { PubType } from '../validators/publications.js';

const SHORTLIST_SIZE = 15;
const MAX_RESULTS = 5;

const select = { id: true, type: true, titre: true, description: true, metadata: true, creeLe: true } as const;

async function loadCandidates(parsed: ParsedQuestion): Promise<Candidate[]> {
  const tokenFilters: Prisma.PublicationWhereInput[] = parsed.terms.slice(0, 6).flatMap((t) => [
    { titre: { contains: escapeLike(t.raw), mode: 'insensitive' as const } },
    { description: { contains: escapeLike(t.raw), mode: 'insensitive' as const } },
  ]);
  // Trois sources complémentaires, dédupliquées : mots de la question, types pressentis, publications récentes.
  const [byTerms, byType, recent] = await Promise.all([
    tokenFilters.length
      ? prisma.publication.findMany({ where: { OR: tokenFilters }, select, orderBy: { creeLe: 'desc' }, take: 60 })
      : Promise.resolve([]),
    parsed.typeHints.length
      ? prisma.publication.findMany({ where: { type: { in: parsed.typeHints } }, select, orderBy: { creeLe: 'desc' }, take: 40 })
      : Promise.resolve([]),
    prisma.publication.findMany({ select, orderBy: { creeLe: 'desc' }, take: 20 }),
  ]);
  const map = new Map<number, Candidate>();
  for (const row of [...byTerms, ...byType, ...recent]) {
    map.set(row.id, { ...row, type: row.type as PubType, metadata: row.metadata as Record<string, unknown> });
  }
  return [...map.values()].sort((a, b) => b.creeLe.getTime() - a.creeLe.getTime());
}

// Garde-fou déterministe : un modèle peut se tromper sur un budget, pas ce code.
const respectsBudget = (c: Candidate, maxPrix: number | null): boolean =>
  maxPrix === null || typeof c.metadata.prix !== 'number' || c.metadata.prix <= maxPrix;

async function askProviders(
  providers: AiProvider[],
  question: string,
  shortlist: Candidate[],
  parsed: ParsedQuestion,
): Promise<{ provider: string; items: { id: number; justification: string }[] } | null> {
  const byId = new Map(shortlist.map((c) => [c.id, c]));
  const messages = [
    { role: 'system' as const, content: SYSTEM_PROMPT },
    { role: 'user' as const, content: buildUserPrompt(question, shortlist, parsed) },
  ];
  for (const provider of providers) {
    try {
      const parsedJson = parseModelJson(await provider.complete(messages));
      if (!parsedJson) {
        console.warn(`[IA] ${provider.name} : réponse non exploitable, fournisseur suivant.`);
        continue;
      }
      // Validation stricte : ids présents dans la présélection, sans doublon, budget respecté, max 5.
      const seen = new Set<number>();
      const items: { id: number; justification: string }[] = [];
      for (const r of parsedJson) {
        const c = byId.get(r.id);
        if (!c || seen.has(r.id) || !respectsBudget(c, parsed.maxPrix)) continue;
        seen.add(r.id);
        items.push({ id: r.id, justification: r.justification || 'Publication pertinente pour ta recherche.' });
        if (items.length === MAX_RESULTS) break;
      }
      return { provider: provider.name, items };
    } catch (err) {
      console.warn(`[IA] ${provider.name} indisponible :`, err instanceof Error ? err.message : err);
    }
  }
  return null;
}

export async function aiSearch(me: number, question: string, providers: AiProvider[] = getProviders()) {
  const parsed = parseQuestion(question);
  const candidates = await loadCandidates(parsed);
  const ranked: Ranked[] = rank(candidates, parsed);

  let source: 'ia' | 'local' = 'local';
  let fournisseur: string | null = null;
  let chosen: { id: number; justification: string }[];

  const ai = providers.length
    ? await askProviders(providers, question, ranked.slice(0, SHORTLIST_SIZE).map((r) => r.candidate), parsed)
    : null;

  if (ai) {
    source = 'ia';
    fournisseur = ai.provider;
    chosen = ai.items;
  } else {
    // Repli : classement local, uniquement les publications qui ont au moins un point commun avec la question.
    chosen = ranked
      .filter((r) => r.relevant)
      .slice(0, MAX_RESULTS)
      .map((r) => ({ id: r.candidate.id, justification: r.justification }));
  }

  const rows = chosen.length
    ? await prisma.publication.findMany({ where: { id: { in: chosen.map((c) => c.id) } }, include: publicationInclude(me) })
    : [];
  const dtoById = new Map(rows.map((r) => [r.id, toDto(r)]));
  const resultats = chosen.flatMap((c) => {
    const dto = dtoById.get(c.id);
    return dto ? [{ ...dto, justification: c.justification }] : [];
  });

  return {
    resultats,
    source,
    fournisseur,
    contraintes: { budgetMax: parsed.maxPrix, types: parsed.typeHints },
  };
}
