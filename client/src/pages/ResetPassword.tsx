import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { PasswordField } from '../components/Field';
import { FormAlert, Spinner } from '../components/States';
import { api, getErrorMessage } from '../lib/api';

export default function ResetPassword() {
  const token = useSearchParams()[0].get('token');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(token ? null : 'Lien incomplet : le jeton est manquant.');
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError('8 caractères minimum, avec au moins une lettre et un chiffre.');
    }
    setBusy(true);
    try {
      const { data } = await api.post<{ message: string }>('/auth/reset-password', { token, motDePasse: password });
      setDone(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Nouveau mot de passe">
      {done ? (
        <div className="space-y-4">
          <FormAlert kind="success" message={done} />
          <Link to="/connexion" className="btn-primary w-full">Se connecter</Link>
        </div>
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
          <PasswordField label="Nouveau mot de passe" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="8 caractères minimum, avec une lettre et un chiffre." />
          <FormAlert message={error} />
          <button type="submit" disabled={busy || !token} className="btn-primary w-full">
            {busy && <Spinner className="h-4 w-4" />}
            Enregistrer
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
