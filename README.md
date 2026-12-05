# CampusLink

Plateforme sociale et entrepreneuriale **réservée aux étudiants de l'UQO** (accès par courriel `@uqo.ca`) :
logement, produits, services, emplois, événements et questions, avec commentaires, « j'aime »,
messagerie directe et un **assistant IA** de recherche en langage naturel.

Projet de synthèse — Informatique, Université du Québec en Outaouais.

| Couche | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 3, React Router 6, Axios, TanStack React Query 5 |
| Backend | Node.js ≥ 20, Express 4, TypeScript, Prisma 7 (adaptateur `pg`), PostgreSQL, JWT, bcrypt, Zod |
| IA | OpenRouter (priorité 1) → Groq (2) → Ollama (3) → classement local de repli — tous gratuits |
| Tests | Vitest, Supertest, React Testing Library |

---

## 1. Prérequis

- **Node.js 22 (LTS) ou 20.19 minimum** (`node -v`)
- **PostgreSQL 14 ou plus** en cours d'exécution

## 2. Installation (5 minutes)

```bash
# 1) Créer la base de données
createdb campuslink            # ou : psql -U postgres -c "CREATE DATABASE campuslink;"

# 2) Configurer le serveur
cp server/.env.example server/.env
#    → ouvrir server/.env et corriger DATABASE_URL (utilisateur / mot de passe PostgreSQL)

# 3) Installer les dépendances (génère aussi le client Prisma)
npm run install:all

# 4) Créer les tables et charger les données de démonstration
npm run setup
```

## 3. Lancer l'application (deux terminaux)

```bash
npm run dev:server     # API sur http://localhost:4000
npm run dev:client     # Interface sur http://localhost:5173
```

Ouvrir **http://localhost:5173** et se connecter avec le compte de démonstration :

| Courriel | Mot de passe |
|---|---|
| `demo@uqo.ca` | `demo1234` |

(Cinq autres comptes existent : `aminata.diallo@uqo.ca`, `marc-andre.tremblay@uqo.ca`, `sofia.rossi@uqo.ca`,
`karim.benali@uqo.ca`, `camille.gagnon@uqo.ca` — même mot de passe.)

> En développement, le client relaie `/api` vers le serveur (proxy Vite) : même origine, donc cookies et CSRF fonctionnent sans configuration.

## 4. Assistant IA (gratuit)

L'assistant fonctionne **sans aucune clé** grâce à un classement local (mots-clés, budget, type).
Pour activer l'IA générative, renseigner au moins un fournisseur dans `server/.env` (ordre de priorité) :

| Priorité | Fournisseur | Clé / réglage |
|---|---|---|
| 1 | OpenRouter | `OPENROUTER_API_KEY` (https://openrouter.ai/keys), modèle `openrouter/free` |
| 2 | Groq | `GROQ_API_KEY` (https://console.groq.com/keys), modèle `llama-3.3-70b-versatile` |
| 3 | Ollama (local) | `OLLAMA_BASE_URL=http://localhost:11434/v1`, puis `ollama pull llama3.2` |

Si un fournisseur échoue (quota, panne), le suivant est essayé, puis le classement local.
Les modèles gratuits évoluent : si un nom de modèle est retiré, changer `*_MODEL` dans `.env`.
Attention : les offres gratuites peuvent journaliser les requêtes ; ne rien y envoyer de confidentiel (seules les publications publiques et la question sont transmises).

## 5. Tests

```bash
# Frontend (aucune base requise)
npm --prefix client test

# Backend : tests unitaires + tests d'intégration (base de TEST dédiée, vidée à chaque exécution !)
createdb campuslink_test
cd server
DATABASE_URL=postgresql://postgres:motdepasse@localhost:5432/campuslink_test npx prisma migrate deploy
TEST_DATABASE_URL=postgresql://postgres:motdepasse@localhost:5432/campuslink_test npm test
# PowerShell (Windows) :  $env:TEST_DATABASE_URL="postgresql://…/campuslink_test"; npm test
```

Sans `TEST_DATABASE_URL`, les tests d'intégration sont ignorés (jamais exécutés sur la base de développement).
Le plan de test complet est dans [`docs/plan-de-test.md`](docs/plan-de-test.md).
Un parcours de bout en bout dans un vrai navigateur (mobile + bureau) est fourni dans [`docs/e2e-parcours.py`](docs/e2e-parcours.py) (Playwright, voir l'en-tête du fichier).

## 6. Déploiement

- **Backend + base (Render ou Railway)** : créer une base PostgreSQL, puis un service Node avec
  - Build : `npm install && npm run build` (dans `server/`)
  - Démarrage : `npx prisma migrate deploy && npm start`
  - Variables : `DATABASE_URL`, `JWT_SECRET` (≥ 32 caractères), `CLIENT_URL` (URL Vercel), `TRUST_PROXY=1`, `NODE_ENV=production`,
    `REQUIRE_EMAIL_VERIFICATION=true`, `SMTP_*` (Brevo, Resend, Gmail…), clés IA.
- **Frontend (Vercel)** : racine `client/`, remplacer l'adresse dans `client/vercel.json` par celle de l'API.
  Le *rewrite* `/api/*` garde le navigateur sur une seule origine (cookies de session et CSRF fiables).
- Ne jamais exécuter `npm run db:seed` en production (il vide la base).

## 7. Structure

```
campuslink/
├── client/                     React + TypeScript + Tailwind
│   └── src/ api/ (React Query) · components/ · context/ · lib/ · pages/
├── server/                     Express + TypeScript + Prisma
│   ├── prisma/                 schema.prisma · migrations/ · seed.ts
│   └── src/ config/ · routes/ · controllers/ · services/ · middleware/ · validators/ · ai/ · lib/
└── docs/                       architecture.md · plan-de-test.md
```

Architecture MVC : **routes → controllers → services → Prisma** (modèle). Détails dans [`docs/architecture.md`](docs/architecture.md).

## 8. Sécurité (résumé)

Courriel `@uqo.ca` validé côté client, serveur (Zod) **et** base (contrainte `CHECK`) ; vérification du courriel par lien à usage unique ;
mots de passe hachés (bcrypt, 12 tours) ; session en **cookie httpOnly** (non lisible par JavaScript) + protection **CSRF** par double soumission ;
`helmet`, CORS restreint, limitation de débit (IP et par utilisateur pour l'IA), validation et assainissement de toutes les entrées,
requêtes SQL paramétrées (Prisma), erreurs centralisées sans fuite de détails, réponses neutres pour « mot de passe oublié »,
contenu des publications isolé comme **donnée** dans le prompt de l'IA (anti-injection), identifiants retournés par l'IA revalidés.

## 9. Identité visuelle

Palette tirée du *Guide de normes graphiques de l'UQO* : bleu officiel **#006085** (PMS 7469) et couleurs complémentaires du guide.
Le logo de l'UQO n'est pas utilisé (autorisation requise) : CampusLink a sa propre marque. Police institutionnelle : Switzer (repli sur les polices système).
