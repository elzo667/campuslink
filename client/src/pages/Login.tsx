import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field, PasswordField } from '../components/Field';
import { FormAlert, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { api, getErrorCode, getErrorMessage } from '../lib/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!/^[^\s@]+@uqo\.ca$/i.test(email.trim())) found.email = 'Entre ton courriel @uqo.ca.';
    if (!password) found.password = 'Entre ton mot de passe.';
    setErrors(found);
    setServerError(null);
    setInfo(null);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setNeedsVerification(getErrorCode(err) === 'EMAIL_NOT_VERIFIED');
      setServerError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      const { data } = await api.post<{ message: string }>('/auth/resend-verification', { emailUqo: email.trim() });
      setInfo(data.message);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <AuthLayout
      title="Content de te revoir"
      subtitle="Connecte-toi avec ton courriel @uqo.ca."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="font-semibold text-brand-600 hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        <Field label="Courriel UQO" type="email" autoComplete="email" inputMode="email" placeholder="prenom.nom@uqo.ca" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordField label="Mot de passe" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <div className="text-right">
          <Link to="/mot-de-passe-oublie" className="text-sm font-medium text-brand-600 hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>
        <FormAlert message={serverError} />
        {needsVerification && (
          <button type="button" onClick={() => void resend()} className="btn-secondary w-full">
            Renvoyer le courriel de confirmation
          </button>
        )}
        <FormAlert message={info} kind="success" />
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Spinner className="h-4 w-4" />}
          Se connecter
        </button>
      </form>
    </AuthLayout>
  );
}
