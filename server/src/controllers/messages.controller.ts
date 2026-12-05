import type { Request, Response } from 'express';
import * as messages from '../services/messages.service.js';
import { currentUserId } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { sendMessageSchema } from '../validators/messages.js';

export async function listConversations(req: Request, res: Response) {
  res.json(await messages.listConversations(currentUserId(req)));
}

export async function unreadCount(req: Request, res: Response) {
  res.json({ count: await messages.unreadCount(currentUserId(req)) });
}

export async function getConversation(req: Request, res: Response) {
  res.json(await messages.getConversation(currentUserId(req), idParam.parse(req.params.userId)));
}

export async function sendMessage(req: Request, res: Response) {
  res.status(201).json(await messages.send(currentUserId(req), sendMessageSchema.parse(req.body)));
}
