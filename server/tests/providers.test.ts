import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { OpenAiCompatibleProvider } from '../src/ai/providers.js';
import { createLimiter } from '../src/middleware/rateLimit.js';

afterEach(() => vi.unstubAllGlobals());

describe('OpenAiCompatibleProvider', () => {
  it('appelle /chat/completions avec la clé et retourne le contenu', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [{ message: { content: 'bonjour' } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const p = new OpenAiCompatibleProvider('Test', 'https://api.exemple.com/v1/', 'modele-x', 'cle-secrete', { 'X-Title': 'CampusLink' });
    await expect(p.complete([{ role: 'user', content: 'salut' }])).resolves.toBe('bonjour');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toBe('https://api.exemple.com/v1/chat/completions');
    expect(init.headers.authorization).toBe('Bearer cle-secrete');
    expect(JSON.parse(init.body as string)).toMatchObject({ model: 'modele-x', temperature: 0.2 });
  });
  it('lève une erreur sur HTTP 429 et sur réponse vide', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }));
    const p = new OpenAiCompatibleProvider('Test', 'https://x/v1', 'm');
    await expect(p.complete([])).rejects.toThrow(/429/);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ choices: [] }) }));
    await expect(p.complete([])).rejects.toThrow(/vide/);
  });
});

describe('limiteur de débit', () => {
  it('répond 429 après la limite', async () => {
    const app = express();
    app.use(createLimiter({ windowMs: 60_000, limit: 2, message: 'Trop de requêtes.', forceEnabled: true }));
    app.get('/', (_req, res) => void res.json({ ok: true }));
    expect((await request(app).get('/')).status).toBe(200);
    expect((await request(app).get('/')).status).toBe(200);
    const blocked = await request(app).get('/');
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('RATE_LIMITED');
  });
});
