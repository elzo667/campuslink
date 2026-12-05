import type { Request, Response } from 'express';
import * as auth from '../services/auth.service.js';
import { clearSessionCookie, currentUserId, setSessionCookie } from '../middleware/auth.js';
import { emailOnlySchema, loginSchema, registerSchema, resetSchema, tokenSchema } from '../validators/auth.js';

export async function register(req: Request, res: Response) {
  const { user, needsVerification } = await auth.register(registerSchema.parse(req.body));
  if (needsVerification) {
    res.status(201).json({
      needsVerification: true,
      message: 'Compte créé. Un lien de confirmation a été envoyé à ton adresse @uqo.ca.',
    });
    return;
  }
  setSessionCookie(res, user.id);
  res.status(201).json({ user, needsVerification: false });
}

export async function login(req: Request, res: Response) {
  const { emailUqo, motDePasse } = loginSchema.parse(req.body);
  const user = await auth.login(emailUqo, motDePasse);
  setSessionCookie(res, user.id);
  res.json({ user });
}

export function logout(_req: Request, res: Response) {
  clearSessionCookie(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  res.json({ user: await auth.getMe(currentUserId(req)) });
}

export async function verifyEmail(req: Request, res: Response) {
  const { token } = tokenSchema.parse(req.body);
  const user = await auth.verifyEmail(token);
  setSessionCookie(res, user.id);
  res.json({ user });
}

export async function resendVerification(req: Request, res: Response) {
  await auth.resendVerification(emailOnlySchema.parse(req.body).emailUqo);
  res.json({ message: "Si un compte non confirmé existe pour cette adresse, un nouveau lien vient d'être envoyé." });
}

export async function forgotPassword(req: Request, res: Response) {
  await auth.requestPasswordReset(emailOnlySchema.parse(req.body).emailUqo);
  res.json({ message: 'Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.' });
}

export async function resetPassword(req: Request, res: Response) {
  const { token, motDePasse } = resetSchema.parse(req.body);
  await auth.resetPassword(token, motDePasse);
  res.json({ message: 'Mot de passe mis à jour. Tu peux maintenant te connecter.' });
}
