import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

// Ces tests n'ont pas besoin de base de données.
describe('sécurité HTTP', () => {
  const app = createApp();

  it('expose /api/health et les en-têtes de sécurité (helmet)', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('émet un jeton CSRF dans un cookie httpOnly', async () => {
    const res = await request(app).get('/api/csrf');
    expect(res.body.csrfToken).toMatch(/^[0-9a-f]{64}$/);
    expect(([] as string[]).concat(res.headers['set-cookie'] ?? []).join(';')).toMatch(/cl_csrf=.*HttpOnly/i);
  });

  it('rejette un jeton CSRF qui ne correspond pas au cookie', async () => {
    const agent = request.agent(app);
    await agent.get('/api/csrf');
    const res = await agent.post('/api/auth/login').set('x-csrf-token', 'faux').send({});
    expect(res.status).toBe(403);
  });

  it('répond 404 JSON sur une route inconnue et 400 sur un JSON invalide', async () => {
    expect((await request(app).get('/api/inconnue')).body.error).toBe('Route introuvable.');
    const agent = request.agent(app);
    const csrf = (await agent.get('/api/csrf')).body.csrfToken;
    const bad = await agent.post('/api/auth/login').set('x-csrf-token', csrf).set('content-type', 'application/json').send('{pas du json');
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe('JSON invalide.');
  });

  it('ne laisse pas passer une session forgée', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'cl_session=jeton.forge.invalide');
    expect(res.status).toBe(401);
  });
});
