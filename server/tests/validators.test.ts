import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, resetSchema } from '../src/validators/auth.js';
import { createPublicationSchema, listQuerySchema } from '../src/validators/publications.js';
import { updateProfileSchema } from '../src/validators/users.js';

const base = { nom: 'Aminata Diallo', motDePasse: 'Motdepasse1' };

describe('validation @uqo.ca', () => {
  it.each(['a@uqo.ca', ' MARC.Andre@UQO.CA ', 'x+y@uqo.ca'])('accepte %s', (email) => {
    expect(registerSchema.safeParse({ ...base, emailUqo: email }).success).toBe(true);
  });
  it.each(['x@gmail.com', 'a@b.com@uqo.ca', '@uqo.ca', 'a@uqo.ca.evil.com', 'a@sub.uqo.ca', 'a b@uqo.ca', ''])('refuse %j', (email) => {
    expect(registerSchema.safeParse({ ...base, emailUqo: email }).success).toBe(false);
  });
  it('normalise le courriel en minuscules', () => {
    const r = registerSchema.parse({ ...base, emailUqo: ' ABC@UQO.CA ' });
    expect(r.emailUqo).toBe('abc@uqo.ca');
  });
});

describe('politique de mot de passe', () => {
  const ok = (p: string) => resetSchema.safeParse({ token: 'x'.repeat(30), motDePasse: p }).success;
  it('exige 8 caractères, une lettre et un chiffre', () => {
    expect(ok('Motdepasse1')).toBe(true);
    expect(ok('court1')).toBe(false);
    expect(ok('uniquementlettres')).toBe(false);
    expect(ok('12345678')).toBe(false);
    expect(ok('a1'.repeat(40))).toBe(false); // > 72 caractères (limite bcrypt)
  });
  it('le login accepte tout mot de passe non vide (pas de fuite de politique)', () => {
    expect(loginSchema.safeParse({ emailUqo: 'a@uqo.ca', motDePasse: 'x' }).success).toBe(true);
  });
});

describe('métadonnées par type de publication', () => {
  const pub = (type: string, metadata: unknown) =>
    createPublicationSchema.safeParse({ type, titre: 'Un titre', description: 'Une description assez longue', metadata });

  it('logement : prix et localisation obligatoires', () => {
    expect(pub('logement', { prix: 650, localisation: 'Hull' }).success).toBe(true);
    expect(pub('logement', { localisation: 'Hull' }).success).toBe(false);
    expect(pub('logement', { prix: 650 }).success).toBe(false);
    expect(pub('logement', { prix: -5, localisation: 'Hull' }).success).toBe(false);
    expect(pub('logement', { prix: '650', localisation: 'Hull' }).success).toBe(false);
  });
  it('événement : date au format ISO et lieu', () => {
    expect(pub('evenement', { date: '2026-12-01', lieu: 'Café' }).success).toBe(true);
    expect(pub('evenement', { date: '01/12/2026', lieu: 'Café' }).success).toBe(false);
  });
  it('question : métadonnées vides, clés inconnues retirées', () => {
    const r = pub('question', { pirate: 'oui' });
    expect(r.success && r.data.metadata).toEqual({});
  });
  it('type inconnu refusé, balises retirées du titre', () => {
    expect(pub('autre', {}).success).toBe(false);
    const r = createPublicationSchema.parse({ type: 'question', titre: 'Salut <b>toi</b>', description: 'Une description assez longue' });
    expect(r.titre).toBe('Salut toi');
  });
});

describe('requête de liste', () => {
  it('ignore les paramètres vides et applique les valeurs par défaut', () => {
    const q = listQuerySchema.parse({ q: '', type: '', prixMax: '700' });
    expect(q).toMatchObject({ page: 1, limit: 12, prixMax: 700 });
    expect(q.type).toBeUndefined();
  });
  it('refuse une limite excessive', () => {
    expect(listQuerySchema.safeParse({ limit: '500' }).success).toBe(false);
  });
});

describe('profil', () => {
  it('photo : https uniquement', () => {
    expect(updateProfileSchema.safeParse({ photoUrl: 'https://exemple.com/a.png' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ photoUrl: '' }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ photoUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ photoUrl: 'http://exemple.com/a.png' }).success).toBe(false);
  });
  it('refuse un corps vide', () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
  });
});
