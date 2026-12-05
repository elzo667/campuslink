import { describe, expect, it } from 'vitest';
import { parseQuestion, rank, type Candidate } from '../src/ai/local.js';
import { parseModelJson } from '../src/ai/prompt.js';

const c = (id: number, type: Candidate['type'], titre: string, description: string, metadata: Record<string, unknown> = {}): Candidate => ({
  id, type, titre, description, metadata, creeLe: new Date(2026, 10, 1, 12, 0, id),
});

const corpus: Candidate[] = [
  c(1, 'logement', 'Chambre meublée près du campus', 'Chambre à Hull, internet inclus.', { prix: 650, localisation: 'Hull' }),
  c(2, 'logement', 'Studio à Gatineau centre', 'Studio sous-loué pour la session.', { prix: 780, localisation: 'Gatineau centre' }),
  c(3, 'emploi', 'Aide-serveur à temps partiel', 'Restaurant près de l’UQO.', { salaire: '16 $/h', localisation: 'Hull' }),
  c(4, 'evenement', "5 à 7 d'accueil des nouveaux étudiants", 'Rencontre pour les nouveaux arrivants.', { date: '2026-12-01', lieu: 'Pavillon Taché' }),
  c(5, 'service', 'Tutorat en mathématiques', 'Calcul 1 et 2.', { prix: 20, unite: 'heure' }),
];

describe('parseQuestion', () => {
  it('détecte le budget maximum', () => {
    expect(parseQuestion('Je cherche un logement à moins de 700 dollars').maxPrix).toBe(700);
    expect(parseQuestion('chambre max 500$').maxPrix).toBe(500);
    expect(parseQuestion('un studio pour 600$').maxPrix).toBe(600);
    expect(parseQuestion('je cherche un emploi étudiant').maxPrix).toBeNull();
  });
  it('détecte les types de publication pressentis', () => {
    expect(parseQuestion('Je cherche un logement près du campus').typeHints).toContain('logement');
    expect(parseQuestion('Je cherche un emploi étudiant').typeHints).toContain('emploi');
    expect(parseQuestion('tutorat en maths').typeHints).toContain('service');
    expect(parseQuestion('une soirée pour rencontrer du monde').typeHints).toContain('evenement');
  });
  it('repère l’intention « nouvel arrivant »', () => {
    expect(parseQuestion('Je suis nouveau à Gatineau').nouveauArrivant).toBe(true);
    expect(parseQuestion('Je cherche un logement').nouveauArrivant).toBe(false);
  });
  it('retire les mots vides et limite le nombre de termes', () => {
    const p = parseQuestion('Je cherche une chambre pour les étudiants près de Hull');
    expect(p.terms.map((t) => t.stem)).toEqual(expect.arrayContaining(['chambre', 'hull']));
    expect(p.terms.map((t) => t.stem)).not.toContain('cherche');
  });
});

describe('rank (classement local)', () => {
  it('« logement à moins de 700 $ » : exclut le studio à 780 $ et classe la chambre en tête', () => {
    const r = rank(corpus, parseQuestion('Je cherche un logement à moins de 700 dollars'));
    expect(r[0]?.candidate.id).toBe(1);
    expect(r.find((x) => x.candidate.id === 2)).toBeUndefined();
    expect(r[0]?.justification).toMatch(/700 \$/);
  });
  it('le budget seul ne rend jamais un résultat pertinent (tutorat à 20 $ ≠ logement)', () => {
    const r = rank(corpus, parseQuestion('Je cherche un logement à moins de 700 dollars'));
    expect(r.filter((x) => x.relevant).map((x) => x.candidate.id)).toEqual([1]);
    expect(r.find((x) => x.candidate.id === 5)?.relevant).toBe(false);
  });
  it('« emploi étudiant » : l’offre d’emploi arrive première', () => {
    expect(rank(corpus, parseQuestion('Je cherche un emploi étudiant'))[0]?.candidate.id).toBe(3);
  });
  it('« nouveau à Gatineau » : met en avant l’événement d’accueil et le studio de Gatineau', () => {
    const ids = rank(corpus, parseQuestion('Je suis nouveau à Gatineau')).slice(0, 3).map((r) => r.candidate.id);
    expect(ids).toContain(4);
    expect(ids).toContain(2);
  });
  it('ignore les accents et les pluriels', () => {
    expect(rank(corpus, parseQuestion('tutorat mathematiques'))[0]?.candidate.id).toBe(5);
  });
});

describe('parseModelJson', () => {
  it('extrait le JSON même entouré de texte ou de balises', () => {
    const txt = '<think>hmm</think>Voici :\n```json\n{"resultats":[{"id":"3","justification":"ok"}]}\n```';
    expect(parseModelJson(txt)).toEqual([{ id: 3, justification: 'ok' }]);
  });
  it('retourne null si la réponse est inexploitable', () => {
    expect(parseModelJson('désolé, je ne peux pas')).toBeNull();
    expect(parseModelJson('{"autre": 1}')).toBeNull();
    expect(parseModelJson('{"resultats": "non"}')).toBeNull();
  });
});
