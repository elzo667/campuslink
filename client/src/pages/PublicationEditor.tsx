import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useCreatePublication, usePublication, useUpdatePublication } from '../api/publications';
import { Icon } from '../components/Icon';
import { PublicationForm, type PublicationFormValues } from '../components/PublicationForm';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/api';

export function PublicationNew() {
  const navigate = useNavigate();
  const toast = useToast();
  const create = useCreatePublication();
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (v: PublicationFormValues) => {
    setError(null);
    create.mutate(v, {
      onSuccess: (pub) => {
        toast.success('Publication créée !');
        navigate(`/publications/${pub.id}`, { replace: true });
      },
      onError: (e) => setError(getErrorMessage(e)),
    });
  };

  return (
    <Shell title="Nouvelle publication" subtitle="Partage un logement, un service, un emploi, un événement ou pose une question.">
      <PublicationForm submitLabel="Publier" busy={create.isPending} serverError={error} onSubmit={onSubmit} onCancel={() => navigate(-1)} />
    </Shell>
  );
}

export function PublicationEdit() {
  const id = Number(useParams().id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const query = usePublication(Number.isInteger(id) ? id : undefined);
  const update = useUpdatePublication(id);
  const [error, setError] = useState<string | null>(null);

  if (query.isPending) return <Shell title="Modifier la publication"><Skeleton className="h-64 w-full" /></Shell>;
  if (query.isError) return <ErrorState message={getErrorMessage(query.error, 'Publication introuvable.')} />;
  if (query.data.auteurId !== user?.id) return <Navigate to={`/publications/${id}`} replace />;

  const onSubmit = (v: PublicationFormValues) => {
    setError(null);
    update.mutate(
      { titre: v.titre, description: v.description, metadata: v.metadata },
      {
        onSuccess: () => {
          toast.success('Modifications enregistrées.');
          navigate(`/publications/${id}`, { replace: true });
        },
        onError: (e) => setError(getErrorMessage(e)),
      },
    );
  };

  return (
    <Shell title="Modifier la publication">
      <PublicationForm initial={query.data} submitLabel="Enregistrer" busy={update.isPending} serverError={error} onSubmit={onSubmit} onCancel={() => navigate(-1)} />
    </Shell>
  );
}

function Shell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <button type="button" onClick={() => navigate(-1)} className="btn-ghost -ml-3 mb-2">
        <Icon name="arrowLeft" className="h-5 w-5" /> Retour
      </button>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      <div className="card mt-5 p-4 sm:p-6">{children}</div>
    </div>
  );
}
