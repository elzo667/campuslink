import { z } from 'zod';
import { emailUqo, motDePasse, optionalText, text } from './common.js';

export const registerSchema = z.object({
  nom: text('Le nom', 2, 100),
  emailUqo,
  motDePasse,
  programme: optionalText('Le programme', 150),
  competences: optionalText('Les compétences', 500),
  nouveauArrivant: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  emailUqo,
  motDePasse: z.string({ error: 'Le mot de passe est obligatoire.' }).min(1, 'Le mot de passe est obligatoire.').max(200),
});

export const emailOnlySchema = z.object({ emailUqo });

export const tokenSchema = z.object({
  token: z.string({ error: 'Jeton manquant.' }).min(20, 'Jeton invalide.').max(200, 'Jeton invalide.'),
});

export const resetSchema = tokenSchema.extend({ motDePasse });

export type RegisterInput = z.infer<typeof registerSchema>;
