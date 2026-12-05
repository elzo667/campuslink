import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

// Aucune page ne doit paraître vide : message clair + action suggérée.
export function EmptyState({ emoji = '🔎', title, children, action }: { emoji?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card animate-fade-in flex flex-col items-center px-6 py-10 text-center">
      <div aria-hidden="true" className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-2xl">
        {emoji}
      </div>
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-600">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, icon = 'alert' }: { message: string; onRetry?: () => void; icon?: IconName }) {
  return (
    <div role="alert" className="card animate-fade-in flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <Icon name={icon} className="h-7 w-7" />
      </div>
      <h2 className="text-base font-bold text-ink">Oups, quelque chose s'est mal passé</h2>
      <p className="mt-1 max-w-sm text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-5">
          Réessayer
        </button>
      )}
    </div>
  );
}

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-brand-600" role="status" aria-label="Chargement">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function FormAlert({ message, kind = 'error' }: { message: string | null | undefined; kind?: 'error' | 'success' }) {
  if (!message) return null;
  const cls = kind === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800';
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`animate-fade-in rounded-xl border px-3.5 py-3 text-sm ${cls}`}>
      {message}
    </div>
  );
}
