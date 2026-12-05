export const PUBLICATION_TYPES = ['logement', 'emploi', 'service', 'produit', 'evenement', 'question'] as const;
export type PublicationType = (typeof PUBLICATION_TYPES)[number];

export interface User {
  id: number;
  nom: string;
  emailUqo: string;
  programme: string | null;
  competences: string | null;
  bio: string | null;
  nouveauArrivant: boolean;
  photoUrl: string | null;
  creeLe: string;
}

export type PublicUser = Omit<User, 'emailUqo'>;

export interface AuthorCard {
  id: number;
  nom: string;
  photoUrl: string | null;
}

export interface Publication {
  id: number;
  auteurId: number;
  type: PublicationType;
  titre: string;
  description: string;
  metadata: Record<string, unknown>;
  creeLe: string;
  auteur: AuthorCard;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
}

export interface PublicationPage {
  items: Publication[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface Comment {
  id: number;
  contenu: string;
  creeLe: string;
  auteurId: number;
  auteur: AuthorCard;
}

export interface Conversation {
  interlocuteur: AuthorCard;
  dernierMessage: string;
  envoyeLe: string;
  moiExpediteur: boolean;
  nonLus: number;
}

export interface ChatMessage {
  id: number;
  expediteurId: number;
  contenu: string;
  envoyeLe: string;
  luLe: string | null;
  publication: { id: number; titre: string } | null;
}

export interface AiResult extends Publication {
  justification: string;
}

export interface AiResponse {
  resultats: AiResult[];
  source: 'ia' | 'local';
  fournisseur: string | null;
  contraintes: { budgetMax: number | null; types: PublicationType[] };
}

export interface PublicationFilters {
  type?: PublicationType;
  q?: string;
  prixMin?: string;
  prixMax?: string;
  localisation?: string;
}
