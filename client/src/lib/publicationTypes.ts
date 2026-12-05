import type { PublicationType } from '../types';
import { formatDateIso, formatPrix } from './format';

export interface TypeMeta {
  label: string;
  plural: string;
  emoji: string;
  hint: string;
  badge: string; // classes Tailwind (fond clair + texte foncé : contraste AA)
}

export const TYPE_META: Record<PublicationType, TypeMeta> = {
  logement: { label: 'Logement', plural: 'Logements', emoji: '🏠', hint: 'Chambre, studio, colocation', badge: 'bg-brand-100 text-brand-800' },
  emploi: { label: 'Emploi', plural: 'Emplois', emoji: '💼', hint: 'Job étudiant, stage, assistanat', badge: 'bg-[#e1ece3] text-[#2f5334]' },
  service: { label: 'Service', plural: 'Services', emoji: '🛠️', hint: 'Tutorat, réparation, traduction', badge: 'bg-[#d3f3ed] text-[#0b5c4e]' },
  produit: { label: 'Produit', plural: 'Produits', emoji: '📦', hint: 'Objets et manuels à vendre', badge: 'bg-[#fde3df] text-[#8a2b20]' },
  evenement: { label: 'Événement', plural: 'Événements', emoji: '🎉', hint: 'Activité, soirée, atelier', badge: 'bg-[#fbf0c4] text-[#6b5400]' },
  question: { label: 'Question', plural: 'Questions', emoji: '❓', hint: 'Demande un conseil', badge: 'bg-slate-200 text-slate2' },
};

export interface FieldDef {
  key: string;
  label: string;
  kind: 'number' | 'text' | 'date';
  required?: boolean;
  placeholder?: string;
  max?: number;
}

// Champs spécifiques à chaque type (miroir du contrat « metadata » validé par le serveur).
export const METADATA_FIELDS: Record<PublicationType, FieldDef[]> = {
  logement: [
    { key: 'prix', label: 'Loyer mensuel ($)', kind: 'number', required: true, placeholder: '650' },
    { key: 'localisation', label: 'Quartier / secteur', kind: 'text', required: true, placeholder: 'Hull, proche campus', max: 100 },
    { key: 'disponibleLe', label: 'Disponible dès le', kind: 'date' },
  ],
  produit: [
    { key: 'prix', label: 'Prix ($)', kind: 'number', required: true, placeholder: '40' },
    { key: 'etat', label: 'État', kind: 'text', placeholder: 'Très bon état', max: 60 },
    { key: 'localisation', label: 'Lieu de remise', kind: 'text', placeholder: 'Hull', max: 100 },
  ],
  service: [
    { key: 'prix', label: 'Tarif ($)', kind: 'number', placeholder: '20' },
    { key: 'unite', label: 'Par…', kind: 'text', placeholder: 'heure, page, séance', max: 30 },
    { key: 'localisation', label: 'Lieu', kind: 'text', placeholder: 'Sur le campus ou en ligne', max: 100 },
  ],
  emploi: [
    { key: 'salaire', label: 'Salaire', kind: 'text', placeholder: '16 $/h', max: 50 },
    { key: 'localisation', label: 'Lieu de travail', kind: 'text', placeholder: 'Hull', max: 100 },
  ],
  evenement: [
    { key: 'date', label: 'Date', kind: 'date', required: true },
    { key: 'lieu', label: 'Lieu', kind: 'text', required: true, placeholder: 'Salle commune, pavillon Taché', max: 100 },
  ],
  question: [],
};

export interface Chip {
  icon: 'tag' | 'pin' | 'calendar' | 'briefcase';
  label: string;
}

// Pastilles d'information affichées sur les cartes et la page de détail.
export function metadataChips(type: PublicationType, m: Record<string, unknown>): Chip[] {
  const str = (k: string) => (typeof m[k] === 'string' && m[k] ? (m[k] as string) : null);
  const chips: Chip[] = [];
  if (typeof m.prix === 'number') {
    const unite = str('unite');
    chips.push({ icon: 'tag', label: `${formatPrix(m.prix)}${type === 'logement' ? ' / mois' : unite ? ` / ${unite}` : ''}` });
  }
  const salaire = str('salaire');
  if (salaire) chips.push({ icon: 'briefcase', label: salaire });
  const date = str('date');
  if (date) chips.push({ icon: 'calendar', label: formatDateIso(date) });
  const dispo = str('disponibleLe');
  if (dispo) chips.push({ icon: 'calendar', label: `Dès le ${formatDateIso(dispo)}` });
  const lieu = str('localisation') ?? str('lieu');
  if (lieu) chips.push({ icon: 'pin', label: lieu });
  const etat = str('etat');
  if (etat) chips.push({ icon: 'tag', label: etat });
  return chips;
}

// Transforme les valeurs saisies dans le formulaire en objet « metadata » propre (champs vides retirés).
export function buildMetadata(type: PublicationType, values: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of METADATA_FIELDS[type]) {
    const v = (values[f.key] ?? '').trim();
    if (v === '') continue;
    out[f.key] = f.kind === 'number' ? Number(v.replace(',', '.')) : v;
  }
  return out;
}

export function metadataToForm(type: PublicationType, m: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of METADATA_FIELDS[type]) {
    const v = m[f.key];
    out[f.key] = v === undefined || v === null ? '' : String(v);
  }
  return out;
}

// Validation côté client (le serveur revalide toujours). Retourne un message par champ en erreur.
export function validatePublication(
  type: PublicationType | null,
  titre: string,
  description: string,
  values: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!type) errors.type = 'Choisis un type de publication.';
  if (titre.trim().length < 3) errors.titre = 'Le titre doit contenir au moins 3 caractères.';
  if (description.trim().length < 10) errors.description = 'La description doit contenir au moins 10 caractères.';
  if (type) {
    for (const f of METADATA_FIELDS[type]) {
      const v = (values[f.key] ?? '').trim();
      if (f.required && v === '') errors[f.key] = `${f.label.replace(/ \(\$\)$/, '')} est obligatoire.`;
      else if (f.kind === 'number' && v !== '' && !(Number(v.replace(',', '.')) >= 0)) errors[f.key] = 'Entre un nombre positif.';
    }
  }
  return errors;
}
