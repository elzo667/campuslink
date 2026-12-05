import type { Request, Response } from 'express';
import * as pubs from '../services/publications.service.js';
import { currentUserId } from '../middleware/auth.js';
import { idParam } from '../validators/common.js';
import { commentSchema, createPublicationSchema, listQuerySchema, updatePublicationSchema } from '../validators/publications.js';

const id = (req: Request) => idParam.parse(req.params.id);

export async function list(req: Request, res: Response) {
  res.json(await pubs.list(currentUserId(req), listQuerySchema.parse(req.query)));
}

export async function getOne(req: Request, res: Response) {
  res.json(await pubs.getOne(currentUserId(req), id(req)));
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await pubs.create(currentUserId(req), createPublicationSchema.parse(req.body)));
}

export async function update(req: Request, res: Response) {
  res.json(await pubs.update(currentUserId(req), id(req), updatePublicationSchema.parse(req.body)));
}

export async function remove(req: Request, res: Response) {
  await pubs.remove(currentUserId(req), id(req));
  res.status(204).end();
}

export async function toggleLike(req: Request, res: Response) {
  res.json(await pubs.toggleLike(currentUserId(req), id(req)));
}

export async function listComments(req: Request, res: Response) {
  res.json(await pubs.listComments(id(req)));
}

export async function addComment(req: Request, res: Response) {
  const { contenu } = commentSchema.parse(req.body);
  res.status(201).json(await pubs.addComment(currentUserId(req), id(req), contenu));
}
