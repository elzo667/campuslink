import type { Request, Response } from 'express';
import { aiSearch } from '../services/ai.service.js';
import { currentUserId } from '../middleware/auth.js';
import { aiSearchSchema } from '../validators/ai.js';

// POST /api/ai/search  { question: "logement près du campus pour moins de 700$" }
export async function search(req: Request, res: Response) {
  const { question } = aiSearchSchema.parse(req.body);
  res.json(await aiSearch(currentUserId(req), question));
}
