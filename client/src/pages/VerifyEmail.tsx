import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { FormAlert, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { api, getErrorMessage } from '../lib/api';
import type { User } from '../types';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(token ? null : 'Lien incomplet : le jeton est manquant.');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return; // le jeton est à usage unique : une seule requête
    started.current = true;
    api
      .post<{ user: User }>('/auth/verify-email', { token })
      .then(({ data }) => {
        setSession(data.user);
        navigate('/', { replace: true });
      })
      .catch((e: unknown) => setError(getErrorMessage(e)));
  }, [token, setSession, navigate]);

  return (
    <AuthLayout title="Confirmation du courriel">
      {error ? (
        <div className="space-y-4">
          <FormAlert message={error} />
          <Link to="/connexion" className="btn-primary w-full">Retour à la connexion</Link>
        </div>
      ) : (
        <div className="flex items-center gap-3 text-brand-600" role="status">
          <Spinner className="h-6 w-6" />
          <span className="text-sm font-medium">Confirmation en cours…</span>
        </div>
      )}
    </AuthLayout>
  );
}
