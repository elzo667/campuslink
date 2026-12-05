# Plan de test

## Stratégie

| Niveau | Outil | Portée |
|---|---|---|
| Unitaire (serveur) | Vitest | Validation `@uqo.ca`, politique de mot de passe, métadonnées par type, assainissement, classement et compréhension de la question, extraction JSON du modèle, client IA (fetch simulé), limiteur de débit |
| Intégration (serveur) | Vitest + Supertest + PostgreSQL de test | Parcours HTTP complets avec vraie base : authentification, publications, interactions, profils, messagerie, assistant IA, sécurité |
| Composants (client) | Vitest + React Testing Library | Carte de publication, formulaire dynamique, routes protégées, formatage, messages d'erreur |
| Bout en bout (manuel/automatisé) | Navigateur (Chromium, 390 px et 1280 px) | Connexion → fil → filtres → détail → « j'aime » → assistant → messagerie → publication → profil |
| Tests utilisateurs | Grille ci-dessous | Compréhension et utilisabilité auprès d'étudiants |

## Scénarios fonctionnels (couverts par des tests automatisés)

| # | Scénario | Résultat attendu |
|---|---|---|
| A1 | Inscription avec un courriel hors `@uqo.ca` | 400, message clair |
| A2 | Inscription valide (vérification activée) | 201, aucune session, courriel envoyé, mot de passe haché en base |
| A3 | Connexion avant confirmation | 403 `EMAIL_NOT_VERIFIED` |
| A4 | Confirmation par lien | Session ouverte (cookie httpOnly, SameSite=Lax) ; lien à usage unique |
| A5 | Mauvais mot de passe / courriel inconnu | 401, même message (pas d'énumération) |
| A6 | Mot de passe oublié → réinitialisation | Réponse neutre ; lien valable une fois ; ancien mot de passe refusé |
| A7 | Jeton expiré | 400 |
| A8 | Requête d'écriture sans jeton CSRF | 403 `CSRF_INVALID` |
| A9 | Route protégée sans session / session forgée | 401 |
| P1 | Création de chaque type avec métadonnées valides/invalides | 201 / 400 |
| P2 | HTML dans titre, description, bio | Balises retirées |
| P3 | Modification / suppression par un autre étudiant | 403 |
| P4 | Filtres : type, mots-clés (ordre libre), prix min/max, lieu, `%` littéral | Résultats exacts |
| P5 | Pagination et tri chronologique inversé | `hasMore`, ordre correct |
| P6 | « J'aime » (bascule) ; commentaires | Compteurs cohérents |
| P7 | Profil public sans courriel ; photo `javascript:` refusée | 200 / 400 |
| M1 | Messages : envoi, historique, non lus, ouverture = lecture | Compteurs exacts |
| M2 | Message à soi-même / destinataire inconnu / vide | 400 / 404 / 400 |
| I1 | « Logement à moins de 700 $ » sans IA | Chambre à 650 $ en tête ; studio à 780 $ exclu ; justification |
| I2 | Fournisseur retourne ids inventés, doublons, hors budget | Filtrés par le serveur |
| I3 | Panne / réponse illisible d'un fournisseur | Fournisseur suivant, puis repli local |
| I4 | Instruction cachée dans une publication | Isolée comme donnée dans le prompt |
| I5 | Question vide ou trop longue | 400 |
| S1 | En-têtes `helmet`, pas de `X-Powered-By`, 404 JSON, JSON invalide | Conforme |

## Responsivité (exigence du superviseur)

Vérifiée à chaque livraison en 390 × 844 (téléphone) et 1280 × 800 (ordinateur) : aucun défilement horizontal, navigation basse sur mobile / en-tête sur bureau, cibles tactiles ≥ 44 px, messagerie en vue liste/conversation sur mobile et en deux colonnes sur bureau. À compléter manuellement : tablette (768 px) et grand écran (1920 px).

## Tests utilisateurs (protocole)

Trois à cinq étudiants (dont au moins un nouvel arrivant), tâches chronométrées sur téléphone :

1. Créer un compte et se connecter.
2. Trouver un logement à moins de 700 $ avec l'assistant IA.
3. Publier un service de tutorat.
4. Contacter l'auteur d'une publication et lire sa réponse.

Pour chaque tâche : réussite (oui/non), temps, erreurs, commentaire libre ; puis note de satisfaction de 1 à 5.
