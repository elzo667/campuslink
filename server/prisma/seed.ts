// Jeu de données de démonstration réaliste (cahier des charges, section 10 : 15 à 20 publications).
//   npm run db:seed
// ATTENTION : vide d'abord toutes les tables. Tous les comptes ont le mot de passe « demo1234 ».
import bcrypt from 'bcrypt';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import type { PubType } from '../src/validators/publications.js';

if (env.isProd && !process.argv.includes('--force')) {
  console.error('Refus : le seed vide la base. En production, ajoute --force si c’est vraiment voulu.');
  process.exit(1);
}

const PASSWORD = 'demo1234';
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000);
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);

const users = [
  { nom: 'Utilisateur Démo', email: 'demo@uqo.ca', programme: 'Baccalauréat en informatique', competences: 'Développement web, tutorat en programmation', bio: 'Étudiant en informatique, je bricole des projets web.', nouveau: false },
  { nom: 'Aminata Diallo', email: 'aminata.diallo@uqo.ca', programme: 'Baccalauréat en administration des affaires', competences: 'Traduction français-anglais, rédaction', bio: 'Arrivée du Sénégal cet automne. J’offre des services de traduction.', nouveau: true },
  { nom: 'Marc-André Tremblay', email: 'marc-andre.tremblay@uqo.ca', programme: 'Génie informatique', competences: 'Tutorat calcul 1 et 2, réparation de vélo', bio: 'Tuteur en maths et mécanicien de vélo à mes heures.', nouveau: false },
  { nom: 'Sofia Rossi', email: 'sofia.rossi@uqo.ca', programme: "Maîtrise en sciences de l'éducation", competences: 'Italien, français, anglais', bio: 'Je cherche à rencontrer du monde et à pratiquer mon français.', nouveau: true },
  { nom: 'Karim Benali', email: 'karim.benali@uqo.ca', programme: 'Baccalauréat en informatique', competences: "Réparation d'ordinateurs, montage vidéo", bio: '', nouveau: true },
  { nom: 'Camille Gagnon', email: 'camille.gagnon@uqo.ca', programme: 'Sciences comptables', competences: 'Déclarations de revenus étudiantes', bio: 'Étudiante en comptabilité, je démystifie les impôts.', nouveau: false },
];

// [index auteur, type, titre, description, metadata, âge en heures]
const publications: [number, PubType, string, string, Record<string, unknown>, number][] = [
  [2, 'logement', 'Chambre meublée près du campus (Hull)', 'Chambre meublée dans une maison partagée à 10 minutes à pied du pavillon Alexandre-Taché. Internet et chauffage inclus.', { prix: 650, localisation: 'Hull, proche campus', disponibleLe: inDays(30) }, 4],
  [5, 'logement', 'Colocataire recherché — 4 1/2 à Aylmer', 'Grand appartement lumineux, 2 chambres libres, quartier calme, arrêt de bus STO au coin de la rue. Non-fumeur.', { prix: 500, localisation: 'Aylmer', disponibleLe: inDays(14) }, 20],
  [4, 'logement', 'Sous-location studio — Gatineau centre', "Studio sous-loué pour la session d'hiver, à 15 minutes en autobus du campus. Idéal pour une personne seule.", { prix: 780, localisation: 'Gatineau centre', disponibleLe: inDays(40) }, 55],
  [3, 'logement', "Chambre dans famille d'accueil étudiante", "Famille chaleureuse qui accueille des étudiants internationaux. Repas du soir inclus. Aide à l'installation les premiers jours.", { prix: 720, localisation: 'Hull', disponibleLe: inDays(10) }, 90],
  [2, 'produit', 'Manuels de comptabilité à vendre', 'Manuels de comptabilité financière et de gestion de la session dernière, très bon état, peu annotés.', { prix: 40, etat: 'Très bon état' }, 8],
  [4, 'produit', "Vélo hybride d'occasion", "Vélo hybride 21 vitesses, révisé ce printemps, idéal pour se déplacer jusqu'au campus. Antivol inclus.", { prix: 120, etat: 'Bon état', localisation: 'Hull' }, 30],
  [1, 'produit', 'Ordinateur portable reconditionné', 'Portable 14 pouces, 16 Go de RAM, SSD 512 Go, batterie neuve. Parfait pour les cours de programmation.', { prix: 450, etat: 'Reconditionné, garantie 3 mois' }, 70],
  [2, 'service', 'Tutorat en mathématiques (calcul 1 et 2)', 'Étudiant en génie offre du tutorat personnalisé en calcul différentiel et intégral, en personne à la bibliothèque ou en ligne.', { prix: 20, unite: 'heure' }, 3],
  [2, 'service', 'Réparation de vélo à prix étudiant', 'Crevaison, freins, changement de vitesses : réparations rapides, sur place ou à domicile dans Hull.', { prix: 15, unite: 'réparation', localisation: 'Hull' }, 26],
  [1, 'service', 'Traduction français-anglais de documents', "Traduction de documents académiques et administratifs (lettres, CV, formulaires d'immigration). Livraison en 48 h.", { prix: 10, unite: 'page' }, 48],
  [4, 'service', 'Dépannage informatique et nettoyage de PC', 'Virus, lenteur, installation de logiciels : je règle ton problème rapidement. Déplacement possible sur le campus.', { prix: 25, unite: 'intervention' }, 100],
  [5, 'service', 'Aide pour la déclaration de revenus étudiante', "Étudiante en comptabilité, j'aide les nouveaux arrivants à comprendre et remplir leurs déclarations d'impôts fédérale et provinciale.", { prix: 30, unite: 'déclaration' }, 120],
  [3, 'emploi', 'Aide-serveur à temps partiel près du campus', "Restaurant à 5 minutes de l'UQO cherche un aide-serveur, horaires flexibles selon l'horaire de cours, fins de semaine surtout.", { salaire: '16 $/h', localisation: 'Hull' }, 12],
  [0, 'emploi', "Assistant de recherche — département d'informatique", "Un professeur cherche un étudiant en informatique pour l'aide à la collecte et au nettoyage de données, 8 h par semaine.", { salaire: '18 $/h', localisation: 'UQO, pavillon Lucien-Brault' }, 75],
  [5, 'evenement', "5 à 7 d'accueil des nouveaux étudiants", "Rencontre conviviale pour les nouveaux arrivants : bouchées, jeux et présentation des services de l'UQO. Gratuit.", { date: inDays(7), lieu: 'Salle commune du pavillon Alexandre-Taché' }, 16],
  [3, 'evenement', "Soirée d'échange linguistique", 'Pratique du français, de l’anglais et de l’espagnol autour d’un café. Tous les niveaux sont les bienvenus.', { date: inDays(14), lieu: 'Café étudiant' }, 40],
  [2, 'question', 'Quel est le meilleur trajet de bus vers le campus ?', "J'arrive d'un autre pays et je ne connais pas le réseau de la STO. Je loge à Aylmer, quelqu'un peut m'expliquer quel autobus prendre ?", {}, 2],
  [3, 'question', 'Où trouver des vêtements d’hiver abordables ?', 'Première année au Québec ! Je cherche des bottes et un manteau chauds sans me ruiner. Des friperies à recommander ?', {}, 36],
];

async function main() {
  console.log('Réinitialisation des tables…');
  await prisma.$executeRaw`TRUNCATE TABLE messages, likes, comments, auth_tokens, publications, users RESTART IDENTITY CASCADE`;

  const hash = await bcrypt.hash(PASSWORD, 12);
  const created = [];
  for (const u of users) {
    created.push(
      await prisma.user.create({
        data: {
          nom: u.nom,
          emailUqo: u.email,
          motDePasseHash: hash,
          programme: u.programme,
          competences: u.competences,
          bio: u.bio || null,
          nouveauArrivant: u.nouveau,
          emailVerifieLe: new Date(),
        },
      }),
    );
  }

  const pubs = [];
  for (const [auteur, type, titre, description, metadata, age] of publications) {
    pubs.push(
      await prisma.publication.create({
        data: { auteurId: created[auteur]!.id, type, titre, description, metadata: metadata as object, creeLe: hoursAgo(age) },
      }),
    );
  }

  // Quelques interactions pour que les pages ne soient pas vides à la démonstration.
  const likes: [number, number][] = [[0, 1], [0, 2], [0, 4], [0, 5], [7, 0], [7, 1], [7, 3], [14, 0], [14, 1], [14, 4], [3, 0], [3, 4], [16, 0], [16, 1]];
  for (const [pubIdx, userIdx] of likes) {
    await prisma.like.create({ data: { publicationId: pubs[pubIdx]!.id, auteurId: created[userIdx]!.id } });
  }
  const comments: [number, number, string, number][] = [
    [0, 1, 'Est-ce que les animaux sont acceptés ?', 3],
    [0, 2, 'Non, désolé, pas d’animaux. La chambre est encore disponible !', 2],
    [7, 1, 'Super, tu donnes des cours aussi en soirée ?', 2],
    [14, 3, 'J’y serai ! Hâte de rencontrer du monde.', 10],
    [16, 0, 'Le 200 depuis Aylmer te dépose près du pavillon Alexandre-Taché.', 1],
  ];
  for (const [pubIdx, userIdx, contenu, age] of comments) {
    await prisma.comment.create({ data: { publicationId: pubs[pubIdx]!.id, auteurId: created[userIdx]!.id, contenu, creeLe: hoursAgo(age) } });
  }
  const msgs: [number, number, number | null, string, number, boolean][] = [
    [1, 0, 0, 'Bonjour, la chambre près du campus est-elle toujours disponible ?', 5, true],
    [0, 1, 0, 'Bonjour Aminata ! Oui, je peux te la faire visiter jeudi.', 4, true],
    [1, 0, null, 'Parfait, jeudi après-midi me convient. Merci !', 3, false],
  ];
  for (const [from, to, pubIdx, contenu, age, lu] of msgs) {
    await prisma.message.create({
      data: {
        expediteurId: created[from]!.id,
        destinataireId: created[to]!.id,
        publicationId: pubIdx === null ? null : pubs[pubIdx]!.id,
        contenu,
        envoyeLe: hoursAgo(age),
        luLe: lu ? hoursAgo(age - 0.5) : null,
      },
    });
  }

  console.log(`Seed terminé : ${created.length} utilisateurs, ${pubs.length} publications.`);
  console.log(`Compte de démonstration : demo@uqo.ca / ${PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
