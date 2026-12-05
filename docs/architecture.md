# Architecture de CampusLink

## Vue d'ensemble

```mermaid
flowchart LR
  U[Navigateur<br/>React + TS + Tailwind] -- "/api (cookie httpOnly + X-CSRF-Token)" --> A[API Express + TS]
  A --> P[(PostgreSQL<br/>via Prisma 7)]
  A -- "présélection + prompt" --> IA{{OpenRouter → Groq → Ollama}}
  A -. "repli" .-> L[Classement local]
  A --> M[SMTP / console]
```

Couches du serveur (MVC) : `routes` (URL + middlewares) → `controllers` (HTTP, validation Zod) → `services` (logique métier, accès Prisma) → base.
Transversal : `middleware/` (auth, CSRF, limites de débit, erreurs), `validators/` (contrats d'entrée), `ai/` (fournisseurs, prompt, classement local), `lib/` (courriel, jetons, assainissement).

## Modèle de données

```mermaid
erDiagram
  users ||--o{ publications : publie
  users ||--o{ comments : écrit
  users ||--o{ likes : aime
  users ||--o{ messages : "envoie / reçoit"
  users ||--o{ auth_tokens : possède
  publications ||--o{ comments : reçoit
  publications ||--o{ likes : reçoit
  publications |o--o{ messages : "contexte (optionnel)"
  users { int id PK
          string email_uqo UK
          string mot_de_passe_hash
          string nom
          string programme
          string competences
          string bio
          bool nouveau_arrivant
          string photo_url
          timestamptz email_verifie_le }
  publications { int id PK
                 int auteur_id FK
                 enum type
                 string titre
                 text description
                 jsonb metadata
                 timestamptz cree_le }
  comments { int id PK
             int publication_id FK
             int auteur_id FK
             text contenu }
  likes { int id PK
          int publication_id FK
          int auteur_id FK }
  messages { int id PK
             int expediteur_id FK
             int destinataire_id FK
             int publication_id FK
             text contenu
             timestamptz lu_le }
  auth_tokens { int id PK
                int user_id FK
                enum kind
                string token_hash UK
                timestamptz expire_le }
```

Choix et justification :

| Choix | Justification |
|---|---|
| `publications.metadata` en **JSONB** | Un seul moteur de publications pour 6 types (prix, lieu, date…) sans multiplier les tables ; contrat par type validé par Zod ; filtrable (`prix`, `localisation`). |
| Index composite `(type, cree_le DESC)` | Fil filtré par type, du plus récent au plus ancien, sans tri en mémoire. |
| Index GIN sur `metadata` | Filtres avancés sur les champs JSON. |
| `UNIQUE (publication_id, auteur_id)` sur `likes` | Un seul « j'aime » par étudiant, garanti par la base. |
| Index `(expediteur_id, destinataire_id, envoye_le DESC)` et `(destinataire_id, lu_le)` | Historique d'une conversation et compteur de messages non lus rapides. |
| `CHECK email_uqo ~ '^…@uqo\.ca$'` | Défense en profondeur : la base refuse tout courriel hors UQO. |
| `auth_tokens.token_hash` (SHA-256) | Le jeton envoyé par courriel n'est jamais stocké en clair. |
| `TIMESTAMPTZ` | Dates correctes quel que soit le fuseau du serveur. |
| `ON DELETE CASCADE` | Supprimer une publication ou un compte nettoie commentaires, likes, messages liés. |

Optimisations : pagination (`page`/`limit`, 50 max), compteurs via `_count` (une requête), sélection de colonnes minimale, présélection SQL avant l'appel IA (15 candidats au lieu de toute la table), chargement différé des pages côté client.

## API REST

Toutes les routes sont préfixées `/api`. Sauf mention, une session (cookie) est requise ; toute requête non-GET exige `X-CSRF-Token` (obtenu via `GET /api/csrf`).

| Méthode | Route | Description |
|---|---|---|
| GET | `/health`, `/csrf` | Santé ; jeton CSRF |
| POST | `/auth/register` | Inscription (`@uqo.ca`) |
| POST | `/auth/login` · `/auth/logout` | Session |
| GET | `/auth/me` | Utilisateur connecté |
| POST | `/auth/verify-email` · `/auth/resend-verification` | Confirmation du courriel |
| POST | `/auth/forgot-password` · `/auth/reset-password` | Récupération du mot de passe |
| GET | `/publications?type&q&prixMin&prixMax&localisation&page&limit` | Fil filtrable et paginé |
| GET · POST | `/publications` · `/publications/:id` | Liste, création, détail |
| PUT · DELETE | `/publications/:id` | Modification / suppression (auteur seulement) |
| GET · POST | `/publications/:id/comments` | Commentaires |
| POST | `/publications/:id/likes` | « J'aime » (bascule) |
| GET · PUT | `/users/:id` · `/users/me` | Profil public ; modification du profil |
| GET | `/messages/conversations` · `/messages/unread-count` · `/messages/:userId` | Messagerie |
| POST | `/messages` | Envoyer un message |
| POST | `/ai/search` | Recherche en langage naturel (10/min/utilisateur) |

## Assistant IA : pipeline

1. **Compréhension locale** de la question : budget (« moins de 700 $ »), types pressentis (logement, emploi…), intention « nouvel arrivant », mots significatifs.
2. **Présélection SQL** : publications contenant les mots, du type pressenti, et les plus récentes ; classement local ; 15 candidats.
3. **Appel du fournisseur** (OpenRouter → Groq → Ollama) avec un prompt qui isole les publications comme données ; JSON strict attendu.
4. **Validation déterministe** : ids présents dans la présélection, sans doublon, budget respecté, 5 résultats maximum.
5. **Repli** : si aucun fournisseur n'est disponible, le classement local produit les résultats et leurs justifications.

## Frontend

Mobile first : barre d'onglets en bas (≤ md), en-tête de navigation dès md, contenu fluide (`max-w-5xl`), cibles tactiles ≥ 44 px, `100dvh`, zones sûres (encoche), `prefers-reduced-motion` respecté.
État serveur géré par React Query (cache, invalidation, interrogation périodique de la messagerie) ; état d'authentification par contexte ; états de chargement (squelettes), vides et d'erreur sur chaque écran.
