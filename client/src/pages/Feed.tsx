import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePublications } from '../api/publications';
import { Icon } from '../components/Icon';
import { PublicationCard } from '../components/PublicationCard';
import { PublicationCardSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/api';
import { TYPE_META } from '../lib/publicationTypes';
import { PUBLICATION_TYPES, type PublicationFilters, type PublicationType } from '../types';

const isType = (v: string | null): v is PublicationType => PUBLICATION_TYPES.includes(v as PublicationType);

export default function Feed() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  const type = params.get('type');
  const filters: PublicationFilters = {
    ...(isType(type) ? { type } : {}),
    ...(params.get('q') ? { q: params.get('q') as string } : {}),
    ...(params.get('prixMin') ? { prixMin: params.get('prixMin') as string } : {}),
    ...(params.get('prixMax') ? { prixMax: params.get('prixMax') as string } : {}),
    ...(params.get('localisation') ? { localisation: params.get('localisation') as string } : {}),
  };
  const advancedCount = [filters.prixMin, filters.prixMax, filters.localisation].filter(Boolean).length;

  const [search, setSearch] = useState(filters.q ?? '');
  const [showFilters, setShowFilters] = useState(advancedCount > 0);

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  // Recherche « au fil de la frappe », sans requête à chaque touche.
  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== (params.get('q') ?? '')) setParam('q', search.trim());
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = usePublications(filters);
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  const hasFilters = Object.keys(filters).length > 0;
  const firstName = user?.nom.split(' ')[0];

  const reset = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  return (
    <div className="space-y-5">
      <section className="animate-fade-in">
        <h1 className="text-2xl font-extrabold tracking-tight">Bonjour {firstName} 👋</h1>
        <p className="mt-1 text-sm text-slate-600">Découvre ce qui se passe sur le campus.</p>
      </section>

      <Link
        to="/assistant"
        className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 p-4 text-white shadow-sm transition active:scale-[0.99]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <Icon name="sparkles" className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Demande à l'assistant IA</span>
          <span className="block truncate text-xs text-brand-100">« Je cherche un logement à moins de 700 $ »</span>
        </span>
        <Icon name="arrowLeft" className="h-5 w-5 rotate-180 transition group-hover:translate-x-0.5" />
      </Link>

      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une publication…"
              aria-label="Rechercher une publication"
              className="input pl-11"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
            aria-controls="filtres-avances"
            aria-label="Filtres avancés"
            className={`btn-secondary relative shrink-0 !px-3.5 ${showFilters ? 'border-brand-300 bg-brand-50' : ''}`}
          >
            <Icon name="sliders" className="h-5 w-5" />
            <span className="hidden sm:inline">Filtres</span>
            {advancedCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-[11px] font-bold text-white">{advancedCount}</span>
            )}
          </button>
        </div>

        {showFilters && (
          <div id="filtres-avances" className="card animate-slide-up grid gap-3 p-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prixMin" className="label">Prix minimum ($)</label>
              <input id="prixMin" type="number" inputMode="numeric" min={0} className="input" value={params.get('prixMin') ?? ''} onChange={(e) => setParam('prixMin', e.target.value)} />
            </div>
            <div>
              <label htmlFor="prixMax" className="label">Prix maximum ($)</label>
              <input id="prixMax" type="number" inputMode="numeric" min={0} className="input" value={params.get('prixMax') ?? ''} onChange={(e) => setParam('prixMax', e.target.value)} />
            </div>
            <div>
              <label htmlFor="localisation" className="label">Lieu</label>
              <input id="localisation" className="input" placeholder="Hull, Aylmer…" value={params.get('localisation') ?? ''} onChange={(e) => setParam('localisation', e.target.value)} />
            </div>
          </div>
        )}

        {/* Catégories : défilement horizontal sur mobile. */}
        <div className="-mx-4 overflow-x-auto px-4 no-scrollbar" role="group" aria-label="Filtrer par type">
          <div className="flex gap-2 pb-1">
            <button type="button" onClick={() => setParam('type', '')} aria-pressed={!filters.type} className={`chip ${!filters.type ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate2 hover:bg-brand-50'}`}>
              Tout
            </button>
            {PUBLICATION_TYPES.map((t) => (
              <button key={t} type="button" onClick={() => setParam('type', filters.type === t ? '' : t)} aria-pressed={filters.type === t} className={`chip ${filters.type === t ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate2 hover:bg-brand-50'}`}>
                <span aria-hidden="true">{TYPE_META[t].emoji}</span>
                {TYPE_META[t].plural}
              </button>
            ))}
          </div>
        </div>
      </div>

      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <PublicationCardSkeleton key={i} />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        hasFilters ? (
          <EmptyState emoji="🔎" title="Aucun résultat" action={<button type="button" onClick={reset} className="btn-secondary">Effacer les filtres</button>}>
            Aucune publication ne correspond à ta recherche. Essaie d'autres mots ou élargis les filtres.
          </EmptyState>
        ) : (
          <EmptyState emoji="🌱" title="Le fil est encore vide" action={<Link to="/publier" className="btn-primary">Faire la première publication</Link>}>
            Sois le premier à publier un logement, un service ou une question pour la communauté.
          </EmptyState>
        )
      ) : (
        <>
          <p className="text-sm text-slate-500" aria-live="polite">
            {total} publication{total > 1 ? 's' : ''}
          </p>
          <div className="grid items-start gap-4 md:grid-cols-2">
            {items.map((p) => (
              <PublicationCard key={p.id} publication={p} />
            ))}
          </div>
          {query.hasNextPage && (
            <div className="flex justify-center pt-2">
              <button type="button" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage} className="btn-secondary min-w-48">
                {query.isFetchingNextPage && <Spinner className="h-4 w-4" />}
                Voir plus
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
