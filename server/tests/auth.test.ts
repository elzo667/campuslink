import { beforeEach, describe, expect, it } from 'vitest';
import { testOutbox } from '../src/lib/mailer.js';
import { prisma } from '../src/lib/prisma.js';
import { createUser, hasDb, newClient, PASSWORD, resetDb } from './helpers.js';

const tokenFromMail = (index = -1) => {
  const mail = testOutbox.at(index);
  const match = mail?.text.match(/token=([\w-]+)/);
  if (!match?.[1]) throw new Error('Aucun jeton dans le courriel');
  return match[1];
};

describe.skipIf(!hasDb)('authentification (intégration)', () => {
  beforeEach(async () => {
    await resetDb();
    testOutbox.length = 0;
  });

  it('refuse les requêtes qui modifient des données sans jeton CSRF', async () => {
    const { agent } = await newClient();
    const res = await agent.post('/api/auth/login').send({ emailUqo: 'a@uqo.ca', motDePasse: 'x' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('CSRF_INVALID');
  });

  it('inscription : refuse un courriel hors @uqo.ca et un mot de passe faible', async () => {
    const c = await newClient();
    let r = await c.post('/api/auth/register', { nom: 'Test', emailUqo: 'test@gmail.com', motDePasse: PASSWORD });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/@uqo\.ca/);
    r = await c.post('/api/auth/register', { nom: 'Test', emailUqo: 'test@uqo.ca', motDePasse: 'abc' });
    expect(r.status).toBe(400);
  });

  it('parcours complet : inscription → connexion refusée → vérification → session → déconnexion', async () => {
    const c = await newClient();
    const reg = await c.post('/api/auth/register', { nom: 'Nouvelle Étudiante', emailUqo: 'Nouvelle@UQO.ca', motDePasse: PASSWORD, nouveauArrivant: true });
    expect(reg.status).toBe(201);
    expect(reg.body.needsVerification).toBe(true);
    expect(reg.headers['set-cookie']).toBeUndefined(); // pas de session avant la confirmation

    // Le mot de passe n'est jamais stocké en clair.
    const stored = await prisma.user.findUniqueOrThrow({ where: { emailUqo: 'nouvelle@uqo.ca' } });
    expect(stored.motDePasseHash).not.toContain(PASSWORD);
    expect(stored.motDePasseHash).toMatch(/^\$2[aby]\$/);

    const denied = await c.post('/api/auth/login', { emailUqo: 'nouvelle@uqo.ca', motDePasse: PASSWORD });
    expect(denied.status).toBe(403);
    expect(denied.body.code).toBe('EMAIL_NOT_VERIFIED');

    expect(testOutbox).toHaveLength(1);
    expect(testOutbox[0]?.to).toBe('nouvelle@uqo.ca');
    const token = tokenFromMail();
    // Seul le hachage du jeton est en base.
    expect(await prisma.authToken.count({ where: { tokenHash: token } })).toBe(0);

    const verified = await c.post('/api/auth/verify-email', { token });
    expect(verified.status).toBe(200);
    expect(verified.body.user.nouveauArrivant).toBe(true);
    expect(verified.body.user.motDePasseHash).toBeUndefined();
    const cookie = ([] as string[]).concat(verified.headers['set-cookie'] ?? []).join(';');
    expect(cookie).toMatch(/cl_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    expect((await c.get('/api/auth/me')).body.user.emailUqo).toBe('nouvelle@uqo.ca');
    // Le jeton est à usage unique.
    expect((await c.post('/api/auth/verify-email', { token })).status).toBe(400);

    expect((await c.post('/api/auth/logout')).status).toBe(204);
    expect((await c.get('/api/auth/me')).status).toBe(401);
  });

  it('connexion : mauvais mot de passe et courriel inconnu donnent le même message', async () => {
    await createUser('a@uqo.ca');
    const c = await newClient();
    const bad = await c.post('/api/auth/login', { emailUqo: 'a@uqo.ca', motDePasse: 'Mauvais123' });
    const unknown = await c.post('/api/auth/login', { emailUqo: 'inconnu@uqo.ca', motDePasse: 'Mauvais123' });
    expect(bad.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(bad.body.error).toBe(unknown.body.error);
  });

  it('refuse un courriel déjà utilisé (409)', async () => {
    await createUser('dup@uqo.ca');
    const r = await (await newClient()).post('/api/auth/register', { nom: 'Doublon', emailUqo: 'dup@uqo.ca', motDePasse: PASSWORD });
    expect(r.status).toBe(409);
  });

  it('mot de passe oublié : réponse neutre, lien valide, nouveau mot de passe, ancien refusé', async () => {
    await createUser('oubli@uqo.ca');
    const c = await newClient();

    const unknown = await c.post('/api/auth/forgot-password', { emailUqo: 'personne@uqo.ca' });
    expect(unknown.status).toBe(200);
    expect(testOutbox).toHaveLength(0); // aucune fuite : même réponse, pas de courriel

    const known = await c.post('/api/auth/forgot-password', { emailUqo: 'oubli@uqo.ca' });
    expect(known.status).toBe(200);
    expect(known.body.message).toBe(unknown.body.message);
    expect(testOutbox).toHaveLength(1);

    const token = tokenFromMail();
    expect((await c.post('/api/auth/reset-password', { token, motDePasse: 'faible' })).status).toBe(400);
    expect((await c.post('/api/auth/reset-password', { token: 'invalide'.repeat(5), motDePasse: 'Nouveau1234' })).status).toBe(400);
    expect((await c.post('/api/auth/reset-password', { token, motDePasse: 'Nouveau1234' })).status).toBe(200);
    expect((await c.post('/api/auth/reset-password', { token, motDePasse: 'Autre12345' })).status).toBe(400); // usage unique

    expect((await c.post('/api/auth/login', { emailUqo: 'oubli@uqo.ca', motDePasse: PASSWORD })).status).toBe(401);
    expect((await c.post('/api/auth/login', { emailUqo: 'oubli@uqo.ca', motDePasse: 'Nouveau1234' })).status).toBe(200);
  });

  it('un jeton expiré est refusé', async () => {
    const u = await createUser('exp@uqo.ca', 'Exp', { verified: false });
    const c = await newClient();
    await c.post('/api/auth/resend-verification', { emailUqo: 'exp@uqo.ca' });
    const token = tokenFromMail();
    await prisma.authToken.updateMany({ where: { userId: u.id }, data: { expireLe: new Date(Date.now() - 1000) } });
    expect((await c.post('/api/auth/verify-email', { token })).status).toBe(400);
  });

  it('les routes protégées exigent une session', async () => {
    const c = await newClient();
    for (const url of ['/api/publications', '/api/messages/conversations', '/api/users/1']) {
      expect((await c.get(url)).status).toBe(401);
    }
    expect((await c.post('/api/ai/search', { question: 'logement' })).status).toBe(401);
  });
});
