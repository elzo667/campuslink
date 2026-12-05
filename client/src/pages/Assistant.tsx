import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAiSearch } from '../api/ai';
import { Icon } from '../components/Icon';
import { MetaChips } from '../components/PublicationCard';
import { Skeleton } from '../components/Skeleton';
import { Spinner } from '../components/States';
import { TypeBadge } from '../components/TypeBadge';
import { getErrorMessage } from '../lib/api';
import type { AiResponse } from '../types';

const SUGGESTIONS = ['Je cherche un logement à moins de 700 $', 'Je suis nouveau à Gatineau', 'Je cherche un emploi étudiant', 'Qui offre du tutorat en maths ?'];

interface Exchange {
  id: number;
  question: string;
  status: 'loading' | 'done' | 'error';
  response?: AiResponse;
  error?: string;
}

export default function Assistant() {
  const search = useAiSearch();
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [text, setText] = useState('');
  const nextId = useRef(1);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [exchanges]);

  const ask = (question: string) => {
    const q = question.trim();
    if (q.length < 3 || search.isPending) return;
    const id = nextId.current++;
    setExchanges((e) => [...e, { id, question: q, status: 'loading' }]);
    setText('');
    search.mutate(q, {
      onSuccess: (response) => setExchanges((e) => e.map((x) => (x.id === id ? { ...x, status: 'done', response } : x))),
      onError: (err) => setExchanges((e) => e.map((x) => (x.id === id ? { ...x, status: 'error', error: getErrorMessage(err) } : x))),
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(text);
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-11.5rem)] min-h-[24rem] max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:h-[calc(100dvh-9rem)]">
      <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-aqua text-white">
          <Icon name="sparkles" className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-base font-extrabold leading-tight">Assistant CampusLink</h1>
          <p className="text-xs text-slate-500">Décris ce que tu cherches, je fouille les publications.</p>
        </div>
      </header>

      <div ref={scroller} className="flex-1 space-y-5 overflow-y-auto bg-surface px-3 py-4 sm:px-4" aria-live="polite">
        {exchanges.length === 0 && (
          <div className="animate-fade-in py-4 text-center">
            <div aria-hidden="true" className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-2xl">✨</div>
            <p className="text-sm font-semibold">Pose ta question en langage naturel</p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">Budget, quartier, type de besoin… je classe les résultats et j'explique pourquoi je te les propose.</p>
            <div className="mt-5 flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => ask(s)} className="chip justify-start border-slate-200 bg-white text-left text-slate2 hover:border-brand-300 hover:bg-brand-50">
                  <Icon name="sparkles" className="h-4 w-4 shrink-0 text-brand-500" />
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {exchanges.map((x) => (
          <div key={x.id} className="space-y-3">
            <div className="flex justify-end">
              <p className="max-w-[85%] animate-fade-in rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2 text-sm text-white">{x.question}</p>
            </div>
            <div className="animate-slide-up space-y-2.5">
              {x.status === 'loading' && (
                <div className="space-y-2" role="status" aria-label="L'assistant réfléchit">
                  <p className="flex items-center gap-2 text-sm text-slate-600"><Spinner className="h-4 w-4 text-brand-600" /> Je cherche dans les publications…</p>
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              )}
              {x.status === 'error' && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">{x.error}</p>}
              {x.status === 'done' && x.response && <Answer response={x.response} />}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-100 p-2.5">
        <label htmlFor="question" className="sr-only">Ta question</label>
        <input
          id="question"
          value={text}
          maxLength={300}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex. : une chambre pas chère près du campus"
          className="input flex-1 !rounded-full"
          autoComplete="off"
        />
        <button type="submit" disabled={search.isPending || text.trim().length < 3} aria-label="Envoyer la question" className="btn-primary !h-11 !w-11 !rounded-full !p-0">
          {search.isPending ? <Spinner className="h-4 w-4" /> : <Icon name="send" className="h-5 w-5" />}
        </button>
      </form>
    </div>
  );
}

function Answer({ response }: { response: AiResponse }) {
  const { resultats, source, fournisseur, contraintes } = response;
  if (resultats.length === 0) {
    return (
      <div className="card p-4 text-sm">
        <p className="font-semibold">Je n'ai rien trouvé qui corresponde.</p>
        <p className="mt-1 text-slate-600">
          Essaie avec d'autres mots, un budget plus large ou un autre quartier. Tu peux aussi{' '}
          <Link to="/publier" className="font-semibold text-brand-600 hover:underline">publier une demande</Link> : la communauté te répondra.
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="text-sm text-slate-700">
        {resultats.length} résultat{resultats.length > 1 ? 's' : ''}
        {contraintes.budgetMax !== null && <> · budget max <strong>{contraintes.budgetMax} $</strong></>}, classé{resultats.length > 1 ? 's' : ''} par pertinence :
      </p>
      <ol className="space-y-2.5">
        {resultats.map((r, i) => (
          <li key={r.id} className="card relative space-y-2 p-3.5 transition hover:border-brand-200 hover:shadow-md">
            <div className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <h3 className="text-sm font-bold leading-snug">
                  <Link to={`/publications/${r.id}`} className="before:absolute before:inset-0 before:content-[''] hover:text-brand-600">{r.titre}</Link>
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <TypeBadge type={r.type} />
                </div>
                <MetaChips publication={r} />
              </div>
            </div>
            <p className="flex gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-900">
              <Icon name="sparkles" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>{r.justification}</span>
            </p>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-slate-400">
        {source === 'ia' ? `Classement généré par IA (${fournisseur}). Vérifie toujours les détails dans la publication.` : 'Classement local (mots-clés, budget, type) : aucun service d’IA disponible pour le moment.'}
      </p>
    </>
  );
}
