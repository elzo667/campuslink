import { z } from 'zod';
import { sanitizeText } from '../lib/sanitize.js';

export const EMAIL_UQO_RE = /^[a-z0-9._%+-]+@uqo\.ca$/;

// Texte assaini (balises retirées, espaces normalisés) avec longueurs min/max et messages en français.
export const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} est obligatoire.` })
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(min, min <= 1 ? `${label} est obligatoire.` : `${label} doit contenir au moins ${min} caractères.`)
        .max(max, `${label} ne doit pas dépasser ${max} caractères.`),
    );

export const optionalText = (label: string, max: number) =>
  z
    .string()
    .transform(sanitizeText)
    .pipe(z.string().max(max, `${label} ne doit pas dépasser ${max} caractères.`))
    .optional();

export const emailUqo = z
  .string({ error: 'Le courriel est obligatoire.' })
  .transform((s) => s.trim().toLowerCase())
  .pipe(z.string().regex(EMAIL_UQO_RE, 'Seuls les courriels @uqo.ca sont acceptés.'));

// 8 à 72 caractères (limite de bcrypt), avec au moins une lettre et un chiffre.
export const motDePasse = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
  .max(72, 'Le mot de passe ne doit pas dépasser 72 caractères.')
  .regex(/[A-Za-z]/, 'Le mot de passe doit contenir au moins une lettre.')
  .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre.');

export const idParam = z.coerce.number().int().positive('Identifiant invalide.');

// Retire les paramètres d'URL vides (« ?q=&type= ») avant validation.
export function cleanQuery(query: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v !== undefined));
}
