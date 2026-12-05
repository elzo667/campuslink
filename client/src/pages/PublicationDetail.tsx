import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAddComment, useComments, useDeletePublication, usePublication } from '../api/publications';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { LikeButton } from '../components/LikeButton';
import { MetaChips } from '../components/PublicationCard';
import { ShareButton } from '../components/ShareButton';
import { ListSkeleton, Skeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { TypeBadge } from '../components/TypeBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/api';
import { pluriel, tempsRelatif } from '../lib/format';

export default function PublicationDetail() {
  const id = Number(useParams().id);
  const valid = Number.isInteger(id) && id > 0;
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const query = usePublication(valid ? id : undefined);
  const del = useDeletePublication();
  const [confirming, setConfirming] = useState(false);

  if (!valid) return <ErrorState message="Cette publication n'existe pas." />;
  if (query.isPending) {
    return (
      <div className="space-y-4" role="status" aria-label="Chargement">
        <Skeleton className="h-9 w-24" />
        <div className="card space-y-4 p-5">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }
  if (query.isError) return <ErrorState message={getErrorMessage(query.error, 'Cette publication est introuvable ou a été supprimée.')} onRetry={() => void query.refetch()} />;

  const p = query.data;
  const isOwner = p.auteurId === user?.id;

  const onDelete = () =>
    del.mutate(p.id, {
      onSuccess: () => {
        toast.success('Publication supprimée.');
        navigate('/', { replace: true });
      },
      onError: (e) => {
        setConfirming(false);
        toast.error(getErrorMessage(e));
      },
    });

  return (
    <div className="mx-auto max-w-2xl animate-fade-in space-y-4">
      <button type="button" onClick={() => navigate(-1)} className="btn-ghost -ml-3">
        <Icon name="arrowLeft" className="h-5 w-5" /> Retour
      </button>

      <article className="card space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <TypeBadge type={p.type} />
          <time dateTime={p.creeLe} className="text-xs text-slate-500">{tempsRelatif(p.creeLe)}</time>
        </div>
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{p.titre}</h1>
        <MetaChips publication={p} />
        <p className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700">{p.description}</p>

        <div className="-ml-2 flex items-center gap-1 border-t border-slate-100 pt-2">
          <LikeButton publicationId={p.id} liked={p.likedByMe} count={p.likesCount} />
          <ShareButton publicationId={p.id} titre={p.titre} label />
        </div>
      </article>

      <section className="card flex flex-wrap items-center gap-3 p-4" aria-label="Auteur">
        <Link to={isOwner ? '/profil' : `/utilisateurs/${p.auteur.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar nom={p.auteur.nom} photoUrl={p.auteur.photoUrl} size="md" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{p.auteur.nom}</span>
            <span className="block text-xs text-slate-500">Voir le profil</span>
          </span>
        </Link>
        {isOwner ? (
          <div className="flex gap-2">
            <Link to={`/publications/${p.id}/modifier`} className="btn-secondary">
              <Icon name="edit" className="h-4 w-4" /> Modifier
            </Link>
            <button type="button" onClick={() => setConfirming(true)} className="btn-secondary !text-red-700" aria-label="Supprimer la publication">
              <Icon name="trash" className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link to={`/messages/${p.auteur.id}?publication=${p.id}`} className="btn-primary">
            <Icon name="message" className="h-4 w-4" /> Contacter
          </Link>
        )}
      </section>

      <Comments publicationId={p.id} />

      <ConfirmDialog
        open={confirming}
        title="Supprimer cette publication ?"
        message="Cette action est définitive : la publication, ses commentaires et ses mentions « j'aime » seront supprimés."
        confirmLabel="Supprimer"
        busy={del.isPending}
        onConfirm={onDelete}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}

function Comments({ publicationId }: { publicationId: number }) {
  const { user } = useAuth();
  const toast = useToast();
  const query = useComments(publicationId);
  const add = useAddComment(publicationId);
  const [text, setText] = useState('');

  useEffect(() => {
    if (query.isSuccess && window.location.hash === '#commentaires') document.getElementById('commentaires')?.scrollIntoView();
  }, [query.isSuccess]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const contenu = text.trim();
    if (!contenu) return;
    add.mutate(contenu, {
      onSuccess: () => setText(''),
      onError: (err) => toast.error(getErrorMessage(err)),
    });
  };

  return (
    <section id="commentaires" aria-labelledby="titre-commentaires" className="scroll-mt-20 space-y-3">
      <h2 id="titre-commentaires" className="text-base font-bold">
        {pluriel(query.data?.length ?? 0, 'commentaire', 'commentaires')}
      </h2>

      <form onSubmit={submit} className="card flex items-end gap-2 p-2.5">
        {user && <Avatar nom={user.nom} photoUrl={user.photoUrl} size="sm" />}
        <label htmlFor="nouveau-commentaire" className="sr-only">Ajouter un commentaire</label>
        <textarea
          id="nouveau-commentaire"
          rows={1}
          value={text}
          maxLength={2000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Écrire un commentaire…"
          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none sm:text-sm"
        />
        <button type="submit" disabled={add.isPending || !text.trim()} aria-label="Publier le commentaire" className="btn-primary !min-h-10 !px-3">
          {add.isPending ? <Spinner className="h-4 w-4" /> : <Icon name="send" className="h-4 w-4" />}
        </button>
      </form>

      {query.isPending ? (
        <ListSkeleton rows={2} />
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState emoji="💬" title="Pas encore de commentaire">Lance la conversation : pose une question ou donne ton avis.</EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {query.data.map((c) => (
            <li key={c.id} className="card animate-fade-in flex gap-3 p-3">
              <Avatar nom={c.auteur.nom} photoUrl={c.auteur.photoUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <Link to={c.auteurId === user?.id ? '/profil' : `/utilisateurs/${c.auteurId}`} className="truncate text-sm font-semibold hover:text-brand-600">
                    {c.auteur.nom}
                  </Link>
                  <time dateTime={c.creeLe} className="shrink-0 text-xs text-slate-500">{tempsRelatif(c.creeLe)}</time>
                </div>
                <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-700">{c.contenu}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
