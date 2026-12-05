import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { Field, PasswordField } from '../components/Field';
import { FormAlert, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ nom: '', email: '', motDePasse: '', programme: '', nouveauArrivant: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (form.nom.trim().length < 2) found.nom = 'Entre ton nom (2 caractères minimum).';
    if (!/^[^\s@]+@uqo\.ca$/i.test(form.email.trim())) found.email = 'Seuls les courriels @uqo.ca sont acceptés.';
    if (form.motDePasse.length < 8 || !/[A-Za-z]/.test(form.motDePasse) || !/\d/.test(form.motDePasse)) {
      found.motDePasse = '8 caractères minimum, avec au moins une lettre et un chiffre.';
    }
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const r = await register({
        nom: form.nom.trim(),
        emailUqo: form.email.trim(),
        motDePasse: form.motDePasse,
        programme: form.programme.trim() || undefined,
        nouveauArrivant: form.nouveauArrivant,
      });
      if (r.needsVerification) setSent(r.message ?? 'Vérifie ta boîte @uqo.ca.');
      else navigate('/', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Vérifie ta boîte courriel">
        <div className="card animate-fade-in space-y-3 p-5 text-center">
          <div aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-2xl">📬</div>
          <p className="text-sm text-slate-700">{sent}</p>
          <p className="text-xs text-slate-500">Le lien est valide 24 heures. Pense à vérifier les courriels indésirables.</p>
          <Link to="/connexion" className="btn-primary w-full">Aller à la connexion</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Rejoins CampusLink"
      subtitle="Réservé aux étudiants de l'UQO."
      footer={
        <>
          Déjà un compte ?{' '}
          <Link to="/connexion" className="font-semibold text-brand-600 hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        <Field label="Nom complet" autoComplete="name" value={form.nom} onChange={(e) => set('nom', e.target.value)} error={errors.nom} />
        <Field label="Courriel UQO" type="email" autoComplete="email" inputMode="email" placeholder="prenom.nom@uqo.ca" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
        <PasswordField label="Mot de passe" autoComplete="new-password" value={form.motDePasse} onChange={(e) => set('motDePasse', e.target.value)} error={errors.motDePasse} hint="8 caractères minimum, avec une lettre et un chiffre." />
        <Field label="Programme d'études (facultatif)" value={form.programme} onChange={(e) => set('programme', e.target.value)} maxLength={150} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <input type="checkbox" checked={form.nouveauArrivant} onChange={(e) => set('nouveauArrivant', e.target.checked)} className="h-5 w-5 rounded border-slate-300 accent-brand-600" />
          <span className="text-sm">Je suis un <strong>nouvel arrivant</strong> à l'UQO</span>
        </label>
        <FormAlert message={serverError} />
        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy && <Spinner className="h-4 w-4" />}
          Créer mon compte
        </button>
      </form>
    </AuthLayout>
  );
}
