import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// En test, les courriels sont conservés en mémoire (pour vérifier les liens).
export const testOutbox: MailMessage[] = [];

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' } : undefined,
    })
  : null;

export async function sendMail(msg: MailMessage): Promise<void> {
  if (env.isTest) {
    testOutbox.push(msg);
    return;
  }
  if (!transporter) {
    // Mode développement : pas de SMTP, on affiche le courriel dans la console.
    console.log(`\n[courriel non envoyé — SMTP non configuré]\nÀ : ${msg.to}\nObjet : ${msg.subject}\n${msg.text}\n`);
    return;
  }
  await transporter.sendMail({ from: env.MAIL_FROM, ...msg });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

function layout(title: string, intro: string, buttonLabel: string, url: string, outro: string): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f4f7f7;font-family:Arial,Helvetica,sans-serif;color:#1f2d35">
<div style="max-width:480px;margin:0 auto;padding:24px">
  <div style="font-size:20px;font-weight:700;color:#006085;margin-bottom:16px">CampusLink</div>
  <div style="background:#fff;border-radius:12px;padding:24px;border:1px solid #e2e8ea">
    <h1 style="font-size:18px;margin:0 0 12px">${escapeHtml(title)}</h1>
    <p style="font-size:14px;line-height:1.5;margin:0 0 20px">${escapeHtml(intro)}</p>
    <a href="${escapeHtml(url)}" style="display:inline-block;background:#006085;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700;font-size:14px">${escapeHtml(buttonLabel)}</a>
    <p style="font-size:12px;color:#5b6b73;margin:20px 0 0;word-break:break-all">Ou copie ce lien : ${escapeHtml(url)}</p>
  </div>
  <p style="font-size:12px;color:#5b6b73">${escapeHtml(outro)}</p>
</div></body></html>`;
}

export function verificationEmail(to: string, nom: string, url: string): MailMessage {
  const intro = `Bonjour ${nom}, confirme ton adresse @uqo.ca pour activer ton compte CampusLink. Le lien est valide 24 heures.`;
  return {
    to,
    subject: 'Confirme ton courriel CampusLink',
    text: `${intro}\n\n${url}\n\nSi tu n'as pas créé de compte, ignore ce message.`,
    html: layout('Confirme ton courriel', intro, 'Confirmer mon courriel', url, "Si tu n'as pas créé de compte, ignore ce message."),
  };
}

export function resetEmail(to: string, nom: string, url: string): MailMessage {
  const intro = `Bonjour ${nom}, tu as demandé à réinitialiser ton mot de passe CampusLink. Le lien est valide 1 heure.`;
  return {
    to,
    subject: 'Réinitialisation de ton mot de passe CampusLink',
    text: `${intro}\n\n${url}\n\nSi tu n'es pas à l'origine de cette demande, ignore ce message : ton mot de passe reste inchangé.`,
    html: layout('Nouveau mot de passe', intro, 'Choisir un nouveau mot de passe', url, "Si tu n'es pas à l'origine de cette demande, ignore ce message."),
  };
}
