import { beforeEach, describe, expect, it } from 'vitest';
import { createUser, hasDb, logement, newClient, resetDb } from './helpers.js';

describe.skipIf(!hasDb)('publications, interactions et profils (intégration)', () => {
  beforeEach(resetDb);

  async function setup() {
    await createUser('auteur@uqo.ca', 'Auteur');
    await createUser('autre@uqo.ca', 'Autre');
    const auteur = await newClient();
    const autre = await newClient();
    const a = await auteur.login('auteur@uqo.ca');
    const b = await autre.login('autre@uqo.ca');
    return { auteur, autre, a, b };
  }

  it('crée, lit, modifie et supprime (auteur seulement)', async () => {
    const { auteur, autre } = await setup();
    const created = await auteur.post('/api/publications', logement);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ type: 'logement', likesCount: 0, commentsCount: 0, likedByMe: false });
    expect(created.body.auteur.nom).toBe('Auteur');
    const id = created.body.id as number;

    expect((await autre.get(`/api/publications/${id}`)).status).toBe(200);
    expect((await autre.put(`/api/publications/${id}`, { titre: 'Piraté' })).status).toBe(403);
    expect((await autre.del(`/api/publications/${id}`)).status).toBe(403);

    const upd = await auteur.put(`/api/publications/${id}`, { titre: 'Nouveau titre', metadata: { prix: 600, localisation: 'Aylmer' } });
    expect(upd.status).toBe(200);
    expect(upd.body.titre).toBe('Nouveau titre');
    expect(upd.body.metadata.prix).toBe(600);
    expect((await auteur.put(`/api/publications/${id}`, { metadata: { localisation: 'Sans prix' } })).status).toBe(400);

    expect((await auteur.del(`/api/publications/${id}`)).status).toBe(204);
    expect((await auteur.get(`/api/publications/${id}`)).status).toBe(404);
    expect((await auteur.get('/api/publications/abc')).status).toBe(400);
  });

  it('valide les types et métadonnées, et assainit le HTML', async () => {
    const { auteur } = await setup();
    expect((await auteur.post('/api/publications', { ...logement, type: 'pirate' })).status).toBe(400);
    expect((await auteur.post('/api/publications', { ...logement, metadata: { localisation: 'Hull' } })).status).toBe(400);
    expect((await auteur.post('/api/publications', { ...logement, titre: 'ab' })).status).toBe(400);
    const r = await auteur.post('/api/publications', { type: 'question', titre: 'Une <script>alert(1)</script>question', description: 'Description <b>assez</b> longue ici' });
    expect(r.status).toBe(201);
    expect(r.body.titre).toBe('Une alert(1)question');
    expect(r.body.description).toBe('Description assez longue ici');
  });

  it('liste : filtre par type, mots-clés, prix, localisation et pagine', async () => {
    const { auteur } = await setup();
    const mk = (body: object) => auteur.post('/api/publications', body);
    await mk({ type: 'logement', titre: 'Chambre à Hull', description: 'Près du campus, internet inclus', metadata: { prix: 650, localisation: 'Hull' } });
    await mk({ type: 'logement', titre: 'Studio Gatineau', description: 'Grand studio lumineux', metadata: { prix: 780, localisation: 'Gatineau centre' } });
    await mk({ type: 'produit', titre: 'Vélo hybride', description: 'Vélo 21 vitesses en bon état', metadata: { prix: 120, localisation: 'Hull' } });
    await mk({ type: 'evenement', titre: 'Soirée jeux', description: 'Soirée jeux de société', metadata: { date: '2027-01-10', lieu: 'Café étudiant à Hull' } });
    await mk({ type: 'question', titre: 'Bus vers le campus ?', description: 'Quel autobus prendre depuis Aylmer ?' });

    const get = async (qs: string) => (await auteur.get(`/api/publications?${qs}`)).body;
    expect((await get('')).total).toBe(5);
    expect((await get('type=logement')).total).toBe(2);
    expect((await get('q=vélo')).items.map((p: { titre: string }) => p.titre)).toEqual(['Vélo hybride']);
    expect((await get('q=VELO hybride')).total).toBe(0); // accents significatifs : « velo » ≠ « vélo »
    expect((await get('q=hybride vélo')).total).toBe(1); // l'ordre des mots est libre
    expect((await get('type=logement&prixMax=700')).items).toHaveLength(1);
    expect((await get('prixMin=700')).items.map((p: { titre: string }) => p.titre)).toEqual(['Studio Gatineau']);
    expect((await get('prixMin=100&prixMax=700')).total).toBe(2);
    expect((await get('localisation=hull')).total).toBe(3); // localisation OU lieu, insensible à la casse
    expect((await get('q=%25')).total).toBe(0); // « % » est cherché littéralement
    expect((await get('type=pirate')).error).toBeDefined();

    const page1 = await get('limit=2&page=1');
    const page2 = await get('limit=2&page=3');
    expect(page1).toMatchObject({ total: 5, hasMore: true });
    expect(page1.items).toHaveLength(2);
    expect(page2.items).toHaveLength(1);
    expect(page2.hasMore).toBe(false);
    // Fil chronologique inversé.
    expect(page1.items[0].titre).toBe('Bus vers le campus ?');
  });

  it('« j’aime » (bascule) et commentaires', async () => {
    const { auteur, autre } = await setup();
    const { body: pub } = await auteur.post('/api/publications', logement);
    const url = `/api/publications/${pub.id}`;

    expect((await autre.post(`${url}/likes`)).body).toEqual({ liked: true, likesCount: 1 });
    expect((await autre.get(url)).body).toMatchObject({ likesCount: 1, likedByMe: true });
    expect((await auteur.get(url)).body.likedByMe).toBe(false);
    expect((await autre.post(`${url}/likes`)).body).toEqual({ liked: false, likesCount: 0 });
    expect((await autre.post('/api/publications/9999/likes')).status).toBe(404);

    expect((await autre.post(`${url}/comments`, { contenu: '   ' })).status).toBe(400);
    const c = await autre.post(`${url}/comments`, { contenu: 'Toujours disponible ?' });
    expect(c.status).toBe(201);
    expect(c.body.auteur.nom).toBe('Autre');
    expect((await auteur.get(`${url}/comments`)).body).toHaveLength(1);
    expect((await auteur.get(url)).body.commentsCount).toBe(1);
  });

  it('profils : public (sans courriel) et modification', async () => {
    const { auteur, autre, a } = await setup();
    await auteur.post('/api/publications', logement);

    const profil = await autre.get(`/api/users/${a.id}`);
    expect(profil.status).toBe(200);
    expect(profil.body.user.emailUqo).toBeUndefined();
    expect(profil.body.user.motDePasseHash).toBeUndefined();
    expect(profil.body.publications).toHaveLength(1);
    expect((await autre.get('/api/users/9999')).status).toBe(404);

    const upd = await auteur.put('/api/users/me', { programme: 'Informatique', bio: 'Bonjour <b>tous</b>', nouveauArrivant: true, photoUrl: 'https://exemple.com/p.png' });
    expect(upd.status).toBe(200);
    expect(upd.body.user).toMatchObject({ programme: 'Informatique', bio: 'Bonjour tous', nouveauArrivant: true });
    expect((await auteur.put('/api/users/me', { photoUrl: 'javascript:alert(1)' })).status).toBe(400);
    expect((await auteur.put('/api/users/me', { programme: '' })).body.user.programme).toBeNull();
  });
});
