import type { ReactNode } from 'react';
import { Logo } from './Logo';

const POINTS = [
  ['🏠', 'Trouve un logement et des colocs près du campus'],
  ['🛠️', 'Offre ou trouve un service : tutorat, réparation, traduction'],
  ['✨', 'Pose ta question à l’assistant IA, en langage naturel'],
];

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-600 p-10 text-white md:flex">
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/50" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-700/60" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight">La plateforme des étudiants de l’UQO.</h2>
          <p className="mt-3 text-brand-100">Un espace réservé, fiable et chaleureux pour se loger, s’entraider et entreprendre.</p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(([emoji, text]) => (
              <li key={text} className="flex items-start gap-3">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-lg">{emoji}</span>
                <span className="pt-1.5 text-sm font-medium">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-brand-200">Réservé aux titulaires d’un courriel @uqo.ca · Projet de synthèse — Informatique</p>
      </aside>

      <div className="flex min-h-dvh flex-col justify-center px-5 py-8 md:min-h-0">
        <div className="mx-auto w-full max-w-sm animate-slide-up">
          <div className="mb-8 md:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
