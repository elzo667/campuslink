import { z } from 'zod';
import { cleanQuery, text } from './common.js';
import { sanitizeText } from '../lib/sanitize.js';

export const PUBLICATION_TYPES = ['produit', 'service', 'logement', 'emploi', 'evenement', 'question'] as const;
export const typeEnum = z.enum(PUBLICATION_TYPES, { error: 'Type de publication invalide.' });
export type PubType = (typeof PUBLICATION_TYPES)[number];

const prix = z.number({ error: 'Le prix doit être un nombre.' }).min(0, 'Le prix ne peut pas être négatif.').max(1_000_000, 'Prix trop élevé.');
const short = (label: string, max: number, min = 0) =>
  z.string().transform(sanitizeText).pipe(z.string().min(min, `${label} est obligatoire.`).max(max, `${label} est trop long (${max} max).`));
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'La date doit être au format AAAA-MM-JJ.');

// Champs spécifiques à chaque type : c'est le contrat du champ JSONB « metadata ».
// Les clés inconnues sont retirées (z.object ignore ce qui n'est pas déclaré).
export const metadataByType = {
  produit: z.object({ prix, etat: short('L’état', 60).optional(), localisation: short('La localisation', 100).optional() }),
  service: z.object({ prix: prix.optional(), unite: short('L’unité', 30).optional(), localisation: short('La localisation', 100).optional() }),
  logement: z.object({ prix, localisation: short('La localisation', 100, 1), disponibleLe: isoDate.optional() }),
  emploi: z.object({ salaire: short('Le salaire', 50).optional(), localisation: short('La localisation', 100).optional() }),
  evenement: z.object({ date: isoDate, lieu: short('Le lieu', 100, 1) }),
  question: z.object({}),
} as const satisfies Record<PubType, z.ZodType>;

export function parseMetadata(type: PubType, raw: unknown, ctx: z.RefinementCtx): Record<string, unknown> {
  const r = metadataByType[type].safeParse(raw ?? {});
  if (!r.success) {
    for (const issue of r.error.issues) {
      ctx.addIssue({ code: 'custom', message: issue.message, path: ['metadata', ...issue.path] });
    }
    return z.NEVER;
  }
  return r.data as Record<string, unknown>;
}

const metadataInput = z.record(z.string(), z.unknown(), { error: 'Métadonnées invalides.' });

export const createPublicationSchema = z
  .object({
    type: typeEnum,
    titre: text('Le titre', 3, 200),
    description: text('La description', 10, 5000),
    metadata: metadataInput.optional().default({}),
  })
  .transform((v, ctx) => ({ ...v, metadata: parseMetadata(v.type, v.metadata, ctx) }));

// Le type ne change pas après la création : la validation de metadata se fait dans le service.
export const updatePublicationSchema = z
  .object({
    titre: text('Le titre', 3, 200),
    description: text('La description', 10, 5000),
    metadata: metadataInput,
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Aucune modification fournie.');

export const commentSchema = z.object({ contenu: text('Le commentaire', 1, 2000) });

const optionalNumber = z.coerce.number().min(0).max(1_000_000).optional();

export const listQuerySchema = z.preprocess(
  (q) => cleanQuery(q as Record<string, unknown>),
  z.object({
    type: typeEnum.optional(),
    q: z.string().transform(sanitizeText).pipe(z.string().max(100)).optional(),
    localisation: z.string().transform(sanitizeText).pipe(z.string().max(100)).optional(),
    prixMin: optionalNumber,
    prixMax: optionalNumber,
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }),
);

export type ListQuery = z.infer<typeof listQuerySchema>;
