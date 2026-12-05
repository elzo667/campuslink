import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo />
      <p aria-hidden="true" className="text-6xl font-extrabold text-brand-200">404</p>
      <h1 className="text-xl font-extrabold">Cette page n'existe pas</h1>
      <p className="max-w-xs text-sm text-slate-600">Le lien est peut-être erroné ou la page a été déplacée.</p>
      <Link to="/" className="btn-primary">Retour à l'accueil</Link>
    </div>
  );
}
