import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field } from '../components/Field';
import { FormAlert, Spinner } from '../components/States';
import { api, getErrorMessage } from '../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@uqo\.ca$/i.test(email.trim())) return setError('Entre ton courriel @uqo.ca.');
    setBusy(true);
    try {
      const { data } = await api.post<{ message: string }>('/auth/forgot-password', { emailUqo: email.trim() });
      setDone(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Entre ton courriel : nous t'envoyons un lien pour en choisir un nouveau."
      footer={<Link to="/connexion" className="font-semibold text-brand-600 hover:underline">← Retour à la connexion</Link>}
    >
      {done ? (
        <FormAlert kind="success" message={done} />
      ) : (
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
          <Field label="Courriel UQO" type="email" autoComplete="email" inputMode="email" placeholder="prenom.nom@uqo.ca" value={email} onChange={(e) => setEmail(e.target.value)} />
          <FormAlert message={error} />
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy && <Spinner className="h-4 w-4" />}
            Envoyer le lien
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
