import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useConversation, useConversations, useSendMessage } from '../api/messages';
import { usePublication } from '../api/publications';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { ListSkeleton, Skeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../lib/api';
import { tempsRelatif } from '../lib/format';

// Hauteur = écran − en-tête − marges − barre mobile (voir Layout).
const FRAME = 'flex h-[calc(100dvh-11.5rem)] min-h-[24rem] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:h-[calc(100dvh-9rem)]';

export default function Messages() {
  const { userId } = useParams();
  const otherId = userId ? Number(userId) : undefined;
  const validOther = otherId !== undefined && Number.isInteger(otherId) && otherId > 0 ? otherId : undefined;

  return (
    <div className={FRAME}>
      {/* Mobile : liste OU conversation. Bureau : les deux côte à côte. */}
      <aside className={`${validOther ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-slate-200 md:w-80 md:border-r`}>
        <ConversationList activeId={validOther} />
      </aside>
      <section className={`${validOther ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`}>
        {validOther ? <Chat key={validOther} otherId={validOther} /> : <NoChat />}
      </section>
    </div>
  );
}

function NoChat() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <div aria-hidden="true" className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-2xl">💬</div>
      <h2 className="font-bold">Tes messages</h2>
      <p className="mt-1 max-w-xs text-sm text-slate-600">Choisis une conversation, ou contacte l'auteur d'une publication avec le bouton « Contacter ».</p>
    </div>
  );
}

function ConversationList({ activeId }: { activeId: number | undefined }) {
  const query = useConversations();
  return (
    <>
      <h1 className="border-b border-slate-100 px-4 py-3.5 text-lg font-extrabold">Messages</h1>
      <div className="flex-1 overflow-y-auto p-2">
        {query.isPending ? (
          <ListSkeleton />
        ) : query.isError ? (
          <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
        ) : query.data.length === 0 ? (
          <EmptyState emoji="✉️" title="Aucune conversation" action={<Link to="/" className="btn-secondary">Parcourir les publications</Link>}>
            Contacte l'auteur d'une publication pour démarrer une conversation.
          </EmptyState>
        ) : (
          <ul className="space-y-1">
            {query.data.map((c) => (
              <li key={c.interlocuteur.id}>
                <Link
                  to={`/messages/${c.interlocuteur.id}`}
                  aria-current={activeId === c.interlocuteur.id ? 'page' : undefined}
                  className={`flex min-h-[3.75rem] items-center gap-3 rounded-xl px-3 py-2 transition ${activeId === c.interlocuteur.id ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
                >
                  <Avatar nom={c.interlocuteur.nom} photoUrl={c.interlocuteur.photoUrl} size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${c.nonLus ? 'font-extrabold' : 'font-semibold'}`}>{c.interlocuteur.nom}</span>
                      <time dateTime={c.envoyeLe} className="shrink-0 text-[11px] text-slate-500">{tempsRelatif(c.envoyeLe)}</time>
                    </span>
                    <span className={`block truncate text-sm ${c.nonLus ? 'font-semibold text-ink' : 'text-slate-500'}`}>
                      {c.moiExpediteur && 'Toi : '}
                      {c.dernierMessage}
                    </span>
                  </span>
                  {c.nonLus > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-bold text-white">{c.nonLus}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Chat({ otherId }: { otherId: number }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const pubParam = Number(params.get('publication'));
  const publicationId = Number.isInteger(pubParam) && pubParam > 0 ? pubParam : undefined;

  const query = useConversation(otherId);
  const send = useSendMessage();
  const aboutPub = usePublication(publicationId);
  const [text, setText] = useState('');
  const scroller = useRef<HTMLDivElement>(null);

  const count = query.data?.messages.length ?? 0;
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, otherId]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const contenu = text.trim();
    if (!contenu) return;
    send.mutate(
      { destinataireId: otherId, contenu, publicationId: publicationId ?? null },
      {
        onSuccess: () => {
          setText('');
          if (publicationId) setParams({}, { replace: true }); // la publication n'est liée qu'au premier message
        },
        onError: (err) => toast.error(getErrorMessage(err)),
      },
    );
  };

  if (query.isError) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ErrorState message={getErrorMessage(query.error, 'Conversation introuvable.')} onRetry={() => navigate('/messages')} />
      </div>
    );
  }

  const other = query.data?.interlocuteur;

  return (
    <>
      <header className="flex items-center gap-2 border-b border-slate-100 px-2 py-2.5 sm:px-3">
        <button type="button" onClick={() => navigate('/messages')} aria-label="Retour aux conversations" className="btn-ghost !px-2.5 md:hidden">
          <Icon name="arrowLeft" className="h-5 w-5" />
        </button>
        {other ? (
          <Link to={`/utilisateurs/${other.id}`} className="flex min-w-0 items-center gap-3">
            <Avatar nom={other.nom} photoUrl={other.photoUrl} size="sm" />
            <span className="truncate text-sm font-bold">{other.nom}</span>
          </Link>
        ) : (
          <Skeleton className="h-8 w-40" />
        )}
      </header>

      <div ref={scroller} className="flex-1 space-y-2 overflow-y-auto bg-surface px-3 py-4" aria-live="polite">
        {query.isPending ? (
          <>
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="ml-auto h-10 w-1/2" />
            <Skeleton className="h-10 w-3/5" />
          </>
        ) : query.data.messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">Aucun message pour le moment. Dis bonjour 👋</p>
        ) : (
          query.data.messages.map((m) => {
            const mine = m.expediteurId === user?.id;
            return (
              <div key={m.id} className={`flex animate-fade-in flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {m.publication && (
                  <Link to={`/publications/${m.publication.id}`} className="mb-1 max-w-[85%] truncate rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-brand-700 shadow-sm">
                    📎 {m.publication.titre}
                  </Link>
                )}
                <div className={`max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2 text-sm ${mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-white text-ink shadow-sm'}`}>
                  {m.contenu}
                </div>
                <time dateTime={m.envoyeLe} className="mt-0.5 px-1 text-[11px] text-slate-400">{tempsRelatif(m.envoyeLe)}</time>
              </div>
            );
          })
        )}
      </div>

      {publicationId && (
        <div className="flex items-center gap-2 border-t border-slate-100 bg-brand-50 px-3 py-2 text-xs text-brand-800">
          <span className="min-w-0 flex-1 truncate">📎 À propos de : <strong>{aboutPub.data?.titre ?? 'la publication'}</strong></span>
          <button type="button" onClick={() => setParams({}, { replace: true })} aria-label="Ne pas lier la publication" className="rounded p-1 hover:bg-brand-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-100 p-2.5">
        <label htmlFor="message" className="sr-only">Ton message</label>
        <textarea
          id="message"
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
          placeholder="Écrire un message…"
          className="input max-h-32 min-h-11 flex-1 resize-none !rounded-2xl"
        />
        <button type="submit" disabled={send.isPending || !text.trim()} aria-label="Envoyer" className="btn-primary !h-11 !w-11 !rounded-full !p-0">
          {send.isPending ? <Spinner className="h-4 w-4" /> : <Icon name="send" className="h-5 w-5" />}
        </button>
      </form>
    </>
  );
}
