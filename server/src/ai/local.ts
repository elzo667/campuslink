// Compréhension et classement LOCAUX d'une question (sans service externe).
// Rôle double : (1) présélectionner les publications envoyées au modèle d'IA,
// (2) servir de repli complet lorsqu'aucun fournisseur d'IA n'est disponible.
import type { PubType } from '../validators/publications.js';

export interface Candidate {
  id: number;
  type: PubType;
  titre: string;
  description: string;
  metadata: Record<string, unknown>;
  creeLe: Date;
}

export interface Term {
  raw: string; // minuscules, accents conservés (requêtes SQL)
  stem: string; // sans accents ni pluriel (comparaison locale)
}

export interface ParsedQuestion {
  terms: Term[];
  typeHints: PubType[];
  maxPrix: number | null;
  nouveauArrivant: boolean;
}

export interface Ranked {
  candidate: Candidate;
  score: number;
  excluded: boolean;
  // Vrai si la publication a un point commun réel avec la question (mot, type, intention). Un budget respecté ne suffit pas.
  relevant: boolean;
  justification: string;
}

const STOPWORDS = new Set(
  ('les des une aux par pour avec sans sur dans chez que qui quoi dont est suis sont etre avoir ont ete cet cette ces mon mes ton tes son ses nos vos leur leurs ' +
    'cherche cherchons chercher recherche trouve trouver besoin voudrais veux souhaite aimerais quelqu quelque quelques plus moins tres bien aussi mais donc ' +
    'ici ceci cela vous nous elle ils elles pas non oui fait faire faut peut peux puis comme quel quelle quels quelles apres avant entre vers pres proche ' +
    'prix dollars dollar cad budget maximum max jusqu etudiant etudiante etudiants uqo campus').split(/\s+/),
);

const TYPE_HINTS: Record<Exclude<PubType, 'question'>, string[]> = {
  logement: ['logement', 'chambre', 'appartement', 'coloc', 'loyer', 'studio', 'sous-loc', 'sous loc', 'habiter', 'loger', ' 4 1/2', ' 3 1/2', 'maison'],
  emploi: ['emploi', 'travail', 'boulot', 'job', 'poste', 'stage', 'recrut', 'embauch', 'salaire', 'temps partiel'],
  service: ['tutorat', 'tuteur', 'tutrice', 'reparation', 'reparer', 'traduction', 'traduire', 'depannage', 'depanner', 'service', 'cours particulier', 'aide en', 'aide pour', 'aider'],
  produit: ['acheter', 'achat', 'vendre', 'vendu', 'velo', 'ordinateur', 'portable', 'manuel', 'livre', 'meuble', 'occasion', 'electromenager'],
  evenement: ['evenement', 'soiree', 'activite', 'sortie', '5 a 7', 'atelier', 'conference', 'rencontrer', 'rencontre', 'party'],
};

const NOUVEAU_WORDS = ['nouveau', 'nouvelle', 'nouvellement', 'arrive', 'arrivee', 'arrivant', 'international', 'premiere annee', 'integrer', 'integration'];
const NOUVEAU_TYPES: PubType[] = ['evenement', 'question', 'service'];

export const TYPE_LABEL: Record<PubType, string> = {
  produit: 'Produit',
  service: 'Service',
  logement: 'Logement',
  emploi: 'Emploi',
  evenement: 'Événement',
  question: 'Question',
};

export const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, ' ');

const singular = (w: string): string => (w.length > 4 && /[sx]$/.test(w) ? w.slice(0, -1) : w);

export function parseQuestion(question: string): ParsedQuestion {
  const n = normalize(question);

  const terms: Term[] = [];
  const seen = new Set<string>();
  // On découpe le texte original (accents conservés) et sa version normalisée en parallèle.
  const rawWords = question.toLowerCase().replace(/['’]/g, ' ').split(/[^\p{L}\p{N}]+/u);
  for (const rawWord of rawWords) {
    const stem = singular(normalize(rawWord));
    if (stem.length < 3 || /^\d+$/.test(stem) || STOPWORDS.has(stem) || seen.has(stem)) continue;
    seen.add(stem);
    terms.push({ raw: singular(rawWord), stem });
    if (terms.length === 8) break;
  }

  const typeHints = (Object.keys(TYPE_HINTS) as (keyof typeof TYPE_HINTS)[]).filter((t) =>
    TYPE_HINTS[t].some((kw) => ` ${n} `.includes(kw)),
  );

  const budget =
    n.match(/(?:moins de|moins que|maximum|max|jusqu a|pas plus de|sous|budget|<=?)\s*(?:de\s*)?(\d{2,5})/) ??
    n.match(/(\d{2,5})\s*(?:\$|dollars?|cad)/);
  const maxPrix = budget?.[1] ? Number(budget[1]) : null;

  const nouveauArrivant = NOUVEAU_WORDS.some((w) => n.includes(w));
  return { terms, typeHints, maxPrix, nouveauArrivant };
}

const metaText = (m: Record<string, unknown>): string =>
  normalize(['localisation', 'lieu', 'etat', 'unite', 'salaire'].map((k) => (typeof m[k] === 'string' ? (m[k] as string) : '')).join(' '));

const prixOf = (m: Record<string, unknown>): number | undefined => (typeof m.prix === 'number' ? m.prix : undefined);

export function rank(candidates: Candidate[], parsed: ParsedQuestion): Ranked[] {
  const ranked = candidates.map((c, index): Ranked => {
    const titre = normalize(c.titre);
    const desc = normalize(c.description);
    const meta = metaText(c.metadata);
    let score = 0;
    const matched: string[] = [];

    for (const t of parsed.terms) {
      let hit = 0;
      if (titre.includes(t.stem)) hit += 3;
      if (desc.includes(t.stem)) hit += 1.5;
      if (meta.includes(t.stem)) hit += 2;
      if (hit > 0) {
        score += hit;
        matched.push(t.raw);
      }
    }

    const typeMatch = parsed.typeHints.includes(c.type);
    if (typeMatch) score += 4;

    let nouveauMatch = false;
    if (parsed.nouveauArrivant) {
      if (NOUVEAU_TYPES.includes(c.type)) score += 1.5;
      if (/accueil|nouveau|arrivant|international/.test(`${titre} ${desc}`)) {
        score += 2;
        nouveauMatch = true;
      }
    }

    const prix = prixOf(c.metadata);
    let excluded = false;
    let underBudget = false;
    if (parsed.maxPrix !== null && prix !== undefined) {
      if (prix > parsed.maxPrix) excluded = true;
      else underBudget = true;
    }
    const relevant = matched.length > 0 || typeMatch || nouveauMatch;
    if (underBudget && relevant) score += 2; // le budget départage les résultats pertinents, il n'en crée pas
    score += 0.01 * (candidates.length - index); // départage : ordre d'arrivée (plus récent d'abord)

    // Justification courte, générée à partir des critères réellement satisfaits.
    const loc = typeof c.metadata.localisation === 'string' ? c.metadata.localisation : typeof c.metadata.lieu === 'string' ? c.metadata.lieu : '';
    const base = `${TYPE_LABEL[c.type]}${prix !== undefined ? ` à ${prix} $` : ''}${loc ? ` — ${loc}` : ''}`;
    const reasons: string[] = [];
    if (underBudget && relevant && parsed.maxPrix !== null) reasons.push(`sous ton budget de ${parsed.maxPrix} $`);
    if (matched.length) reasons.push(`correspond à ${matched.slice(0, 3).map((m) => `« ${m} »`).join(', ')}`);
    if (typeMatch && !matched.length) reasons.push('type de publication recherché');
    if (nouveauMatch) reasons.push('pensé pour les nouveaux arrivants');
    const justification = reasons.length ? `${base} : ${reasons.join(', ')}.` : `${base}.`;

    return { candidate: c, score, excluded, relevant, justification };
  });

  return ranked.filter((r) => !r.excluded).sort((a, b) => b.score - a.score);
}
