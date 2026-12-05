import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { badRequest, conflict, forbidden, unauthorized } from '../lib/errors.js';
import { generateToken, hashToken } from '../lib/tokens.js';
import { resetEmail, sendMail, verificationEmail } from '../lib/mailer.js';
import { TokenKind } from '../generated/prisma/enums.js';
import type { RegisterInput } from '../validators/auth.js';

const BCRYPT_ROUNDS = 12;
// Hachage factice : on compare toujours un hachage, que le courriel existe ou non (anti-énumération par le temps de réponse).
const DUMMY_HASH = bcrypt.hashSync('mot-de-passe-factice', BCRYPT_ROUNDS);

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

export const PUBLIC_USER_SELECT = {
  id: true,
  nom: true,
  emailUqo: true,
  programme: true,
  competences: true,
  bio: true,
  nouveauArrivant: true,
  photoUrl: true,
  creeLe: true,
} as const;

async function issueToken(userId: number, kind: TokenKind, ttlMs: number): Promise<string> {
  const { token, hash } = generateToken();
  // Un seul jeton actif par type et par utilisateur.
  await prisma.authToken.deleteMany({ where: { userId, kind } });
  await prisma.authToken.create({ data: { userId, kind, tokenHash: hash, expireLe: new Date(Date.now() + ttlMs) } });
  return token;
}

// Un échec d'envoi de courriel ne doit jamais faire échouer la requête (l'utilisateur peut redemander le lien).
async function safeSend(promise: Promise<void>): Promise<void> {
  try {
    await promise;
  } catch (err) {
    console.error("Échec de l'envoi du courriel :", err);
  }
}

async function sendVerification(user: { id: number; nom: string; emailUqo: string }): Promise<void> {
  const token = await issueToken(user.id, TokenKind.VERIFY_EMAIL, VERIFY_TTL_MS);
  const url = `${env.CLIENT_URL}/verifier-courriel?token=${token}`;
  await safeSend(sendMail(verificationEmail(user.emailUqo, user.nom, url)));
}

export async function register(input: RegisterInput) {
  const hash = await bcrypt.hash(input.motDePasse, BCRYPT_ROUNDS);
  const requireVerification = env.REQUIRE_EMAIL_VERIFICATION;
  const existing = await prisma.user.findUnique({ where: { emailUqo: input.emailUqo }, select: { id: true } });
  if (existing) throw conflict('Ce courriel est déjà utilisé.');

  const user = await prisma.user.create({
    data: {
      nom: input.nom,
      emailUqo: input.emailUqo,
      motDePasseHash: hash,
      programme: input.programme || null,
      competences: input.competences || null,
      nouveauArrivant: input.nouveauArrivant,
      emailVerifieLe: requireVerification ? null : new Date(),
    },
    select: PUBLIC_USER_SELECT,
  });
  if (requireVerification) await sendVerification(user);
  return { user, needsVerification: requireVerification };
}

export async function login(emailUqo: string, motDePasse: string) {
  const user = await prisma.user.findUnique({ where: { emailUqo } });
  const ok = await bcrypt.compare(motDePasse, user?.motDePasseHash ?? DUMMY_HASH);
  if (!user || !ok) throw unauthorized('Courriel ou mot de passe incorrect.', 'INVALID_CREDENTIALS');
  if (env.REQUIRE_EMAIL_VERIFICATION && !user.emailVerifieLe) {
    throw forbidden('Confirme ton courriel avant de te connecter (vérifie ta boîte @uqo.ca).', 'EMAIL_NOT_VERIFIED');
  }
  return prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: PUBLIC_USER_SELECT });
}

export async function verifyEmail(token: string) {
  const record = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.kind !== TokenKind.VERIFY_EMAIL || record.expireLe < new Date()) {
    throw badRequest('Lien invalide ou expiré. Demande un nouveau courriel de confirmation.', 'TOKEN_INVALID');
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerifieLe: new Date() } }),
    prisma.authToken.delete({ where: { id: record.id } }),
  ]);
  return prisma.user.findUniqueOrThrow({ where: { id: record.userId }, select: PUBLIC_USER_SELECT });
}

// Réponse identique que le compte existe ou non (aucune fuite d'information).
export async function resendVerification(emailUqo: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { emailUqo } });
  if (user && !user.emailVerifieLe) await sendVerification(user);
}

export async function requestPasswordReset(emailUqo: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { emailUqo } });
  if (!user) return;
  const token = await issueToken(user.id, TokenKind.RESET_PASSWORD, RESET_TTL_MS);
  const url = `${env.CLIENT_URL}/reinitialiser?token=${token}`;
  await safeSend(sendMail(resetEmail(user.emailUqo, user.nom, url)));
}

export async function resetPassword(token: string, motDePasse: string): Promise<void> {
  const record = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.kind !== TokenKind.RESET_PASSWORD || record.expireLe < new Date()) {
    throw badRequest('Lien invalide ou expiré. Refais une demande de réinitialisation.', 'TOKEN_INVALID');
  }
  const hash = await bcrypt.hash(motDePasse, BCRYPT_ROUNDS);
  await prisma.$transaction([
    // Réinitialiser le mot de passe via un lien reçu sur la boîte @uqo.ca prouve aussi la propriété du courriel.
    prisma.user.update({ where: { id: record.userId }, data: { motDePasseHash: hash, emailVerifieLe: new Date() } }),
    prisma.authToken.deleteMany({ where: { userId: record.userId } }),
  ]);
}

export async function getMe(userId: number) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: PUBLIC_USER_SELECT });
  if (!user) throw unauthorized('Compte introuvable. Reconnecte-toi.', 'SESSION_EXPIRED');
  return user;
}
