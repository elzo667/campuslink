// Assainissement des entrées texte (défense en profondeur : React échappe déjà à l'affichage).
// On retire les balises HTML et commentaires, les caractères de contrôle, et on normalise les espaces.
// « budget <700$ » est conservé : seule une vraie balise (« <b> », « </p> », « <script ») est retirée.
const TAG_RE = /<\/?[a-zA-Z][^>]*>?|<!--[\s\S]*?-->/g;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value: string): string {
  return value
    .normalize('NFC')
    .replace(TAG_RE, '')
    .replace(CONTROL_RE, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Échappe les caractères spéciaux de LIKE/ILIKE pour une recherche littérale.
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
