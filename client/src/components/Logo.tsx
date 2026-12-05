import { Link } from 'react-router-dom';

// Marque CampusLink (pas le logo de l'UQO : son usage par des étudiants exige l'autorisation écrite de la DCR).
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#006085" />
      <path d="M26 38l12-12M23 31l-4 4a7 7 0 0010 10l4-4M41 33l4-4a7 7 0 00-10-10l-4 4" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ to = '/', light = false }: { to?: string; light?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 rounded-lg" aria-label="CampusLink — accueil">
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand-700'}`}>
        Campus<span className={light ? 'text-aqua' : 'text-brand-500'}>Link</span>
      </span>
    </Link>
  );
}
