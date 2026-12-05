import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useUpdateProfile, useUser } from '../api/users';
import { Avatar } from '../components/Avatar';
import { Field, TextArea } from '../components/Field';
import { Icon } from '../components/Icon';
import { PublicationCard } from '../components/PublicationCard';
import { PublicationCardSkeleton, Skeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, FormAlert, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/api';
import { pluriel } from '../lib/format';
import type { PublicUser, User } from '../types';

function ProfileHeader({ user, own, onEdit }: { user: PublicUser | User; own: boolean; onEdit?: () => void }) {
  const { logout } = useAuth();
  return (
    <section className="card animate-fade-in overflow-hidden">
      <div className="h-20 bg-gradient-to-r from-brand-600 to-brand-400 sm:h-24" aria-hidden="true" />
      <div className="px-4 pb-5 sm:px-6">
        <div className="-mt-10 flex items-end justify-between">
          <div className="rounded-full ring-4 ring-white">
            <Avatar nom={user.nom} photoUrl={user.photoUrl} size="lg" />
          </div>
          {own ? (
            <button type="button" onClick={onEdit} className="btn-secondary">
              <Icon name="edit" className="h-4 w-4" /> Modifier
            </button>
          ) : (
            <Link to={`/messages/${user.id}`} className="btn-primary">
              <Icon name="message" className="h-4 w-4" /> Écrire
            </Link>
          )}
        </div>
        <h1 className="mt-3 text-xl font-extrabold tracking-tight">{user.nom}</h1>
        {user.programme && <p className="text-sm text-slate-600">{user.programme}</p>}
        {user.nouveauArrivant && (
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#fbf0c4] px-2.5 py-1 text-xs font-semibold text-[#6b5400]">
            <span aria-hidden="true">👋</span> Nouvel arrivant
          </span>
        )}
        {user.bio && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{user.bio}</p>}
        {user.competences && (
          <div className="mt-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">Compétences</h2>
            <p className="mt-1 text-sm text-slate-700">{user.competences}</p>
          </div>
        )}
        {own && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">{(user as User).emailUqo}</span>
            <button type="button" onClick={() => void logout()} className="btn-ghost !text-red-700 md:hidden">
              <Icon name="logout" className="h-4 w-4" /> Se déconnecter
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function EditForm({ user, onDone }: { user: User; onDone: () => void }) {
  const update = useUpdateProfile();
  const toast = useToast();
  const [f, setF] = useState({
    nom: user.nom,
    programme: user.programme ?? '',
    competences: user.competences ?? '',
    bio: user.bio ?? '',
    photoUrl: user.photoUrl ?? '',
    nouveauArrivant: user.nouveauArrivant,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (f.nom.trim().length < 2) found.nom = 'Le nom doit contenir au moins 2 caractères.';
    if (f.photoUrl.trim() && !/^https:\/\/\S+$/i.test(f.photoUrl.trim())) found.photoUrl = "L'adresse de la photo doit commencer par https://";
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;
    update.mutate(
      { ...f, nom: f.nom.trim(), photoUrl: f.photoUrl.trim() },
      {
        onSuccess: () => {
          toast.success('Profil mis à jour.');
          onDone();
        },
        onError: (err) => setServerError(getErrorMessage(err)),
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="card animate-slide-up space-y-4 p-4 sm:p-6">
      <h2 className="text-lg font-bold">Modifier mon profil</h2>
      <Field label="Nom complet" value={f.nom} onChange={(e) => set('nom', e.target.value)} error={errors.nom} maxLength={100} />
      <Field label="Programme d'études" value={f.programme} onChange={(e) => set('programme', e.target.value)} maxLength={150} />
      <TextArea label="Compétences" rows={2} value={f.competences} onChange={(e) => set('competences', e.target.value)} maxLength={500} hint="Séparées par des virgules : tutorat, traduction, réparation…" />
      <TextArea label="Bio" rows={3} value={f.bio} onChange={(e) => set('bio', e.target.value)} maxLength={500} />
      <Field label="Photo (adresse https://)" type="url" inputMode="url" value={f.photoUrl} onChange={(e) => set('photoUrl', e.target.value)} error={errors.photoUrl} placeholder="https://…" />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3">
        <input type="checkbox" checked={f.nouveauArrivant} onChange={(e) => set('nouveauArrivant', e.target.checked)} className="h-5 w-5 rounded accent-brand-600" />
        <span className="text-sm">Je suis un <strong>nouvel arrivant</strong></span>
      </label>
      <FormAlert message={serverError} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onDone} className="btn-secondary">Annuler</button>
        <button type="submit" disabled={update.isPending} className="btn-primary">
          {update.isPending && <Spinner className="h-4 w-4" />}
          Enregistrer
        </button>
      </div>
    </form>
  );
}

function ProfileBody({ userId, own }: { userId: number; own: boolean }) {
  const { user: me } = useAuth();
  const query = useUser(userId);
  const [editing, setEditing] = useState(false);

  if (query.isPending) {
    return (
      <div className="space-y-4" role="status" aria-label="Chargement">
        <div className="card space-y-3 p-5">
          <Skeleton className="h-20 w-20 rounded-full" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <PublicationCardSkeleton />
      </div>
    );
  }
  if (query.isError) return <ErrorState message={getErrorMessage(query.error, 'Profil introuvable.')} onRetry={() => void query.refetch()} />;

  const { user, publications } = query.data;
  // Pour son propre profil, on affiche les données à jour de la session (courriel inclus).
  const shown = own && me ? me : user;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {editing && me ? <EditForm user={me} onDone={() => setEditing(false)} /> : <ProfileHeader user={shown} own={own} onEdit={() => setEditing(true)} />}

      <section aria-labelledby="pubs" className="space-y-3">
        <h2 id="pubs" className="text-base font-bold">
          {own ? 'Mes publications' : 'Publications'} · {pluriel(publications.length, 'publication', 'publications')}
        </h2>
        {publications.length === 0 ? (
          <EmptyState emoji="📝" title={own ? "Tu n'as encore rien publié" : 'Aucune publication pour le moment'} action={own ? <Link to="/publier" className="btn-primary">Publier maintenant</Link> : undefined}>
            {own ? 'Offre un service, vends un objet ou pose une question à la communauté.' : "Cet étudiant n'a pas encore publié."}
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {publications.map((p) => (
              <PublicationCard key={p.id} publication={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function MyProfile() {
  const { user } = useAuth();
  if (!user) return null;
  return <ProfileBody userId={user.id} own />;
}

export function UserProfile() {
  const { user: me } = useAuth();
  const navigate = useNavigate();
  const id = Number(useParams().id);
  if (!Number.isInteger(id) || id <= 0) return <ErrorState message="Ce profil n'existe pas." onRetry={() => navigate('/')} />;
  if (id === me?.id) return <Navigate to="/profil" replace />;
  return <ProfileBody userId={id} own={false} />;
}
