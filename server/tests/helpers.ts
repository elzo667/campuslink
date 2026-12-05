import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const hasDb = Boolean(process.env.TEST_DATABASE_URL);
export const PASSWORD = 'Motdepasse1';

export async function resetDb() {
  await prisma.$executeRaw`TRUNCATE TABLE messages, likes, comments, auth_tokens, publications, users RESTART IDENTITY CASCADE`;
}

export async function createUser(email: string, nom = 'Test Étudiant', extra: { verified?: boolean } = {}) {
  return prisma.user.create({
    data: {
      nom,
      emailUqo: email,
      motDePasseHash: await bcrypt.hash(PASSWORD, 4),
      emailVerifieLe: extra.verified === false ? null : new Date(),
    },
  });
}

// Client HTTP avec cookies + jeton CSRF déjà récupéré (comme le fait le frontend).
export async function newClient() {
  const agent = request.agent(createApp());
  const csrf = (await agent.get('/api/csrf')).body.csrfToken as string;
  return {
    agent,
    csrf,
    get: (url: string) => agent.get(url),
    post: (url: string, body: object = {}) => agent.post(url).set('x-csrf-token', csrf).send(body),
    put: (url: string, body: object = {}) => agent.put(url).set('x-csrf-token', csrf).send(body),
    del: (url: string) => agent.delete(url).set('x-csrf-token', csrf),
    async login(email: string) {
      const res = await agent.post('/api/auth/login').set('x-csrf-token', csrf).send({ emailUqo: email, motDePasse: PASSWORD });
      if (res.status !== 200) throw new Error(`login échoué (${res.status}) : ${JSON.stringify(res.body)}`);
      return res.body.user as { id: number };
    },
  };
}

export const logement = { type: 'logement', titre: 'Chambre près du campus', description: 'Chambre meublée à dix minutes à pied.', metadata: { prix: 650, localisation: 'Hull' } };
