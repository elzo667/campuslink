import { z } from 'zod';
import { optionalText, text } from './common.js';

// https uniquement : pas de contenu mixte, pas de schémas dangereux (javascript:, data:).
const photoUrl = z
  .string()
  .trim()
  .max(500, "L'URL de la photo est trop longue.")
  .refine((v) => v === '' || /^https:\/\/[^\s]+$/i.test(v), "L'URL de la photo doit commencer par https://.");

export const updateProfileSchema = z
  .object({
    nom: text('Le nom', 2, 100),
    programme: optionalText('Le programme', 150),
    competences: optionalText('Les compétences', 500),
    bio: optionalText('La bio', 500),
    nouveauArrivant: z.boolean(),
    photoUrl,
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, 'Aucune modification fournie.');
