import { z } from 'zod';
import { text } from './common.js';

export const sendMessageSchema = z.object({
  destinataireId: z.coerce.number().int().positive('Destinataire invalide.'),
  publicationId: z.coerce.number().int().positive('Publication invalide.').nullish(),
  contenu: text('Le message', 1, 2000),
});
