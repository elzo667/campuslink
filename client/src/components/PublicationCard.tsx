import { Link } from 'react-router-dom';
import { metadataChips } from '../lib/publicationTypes';
import { tempsRelatif } from '../lib/format';
import type { Publication } from '../types';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { LikeButton } from './LikeButton';
import { ShareButton } from './ShareButton';
import { TypeBadge } from './TypeBadge';

export function MetaChips({ publication }: { publication: Pick<Publication, 'type' | 'metadata'> }) {
  const chips = metadataChips(publication.type, publication.metadata);
  if (chips.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {chips.map((c, i) => (
        <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
          <Icon name={c.icon} className="h-3.5 w-3.5" />
          {c.label}
        </li>
      ))}
    </ul>
  );
}

export function PublicationCard({ publication: p }: { publication: Publication }) {
  return (
    <article className="card relative animate-slide-up space-y-3 p-4 transition hover:border-brand-200 hover:shadow-md">
      <header className="flex items-center gap-3">
        <Avatar nom={p.auteur.nom} photoUrl={p.auteur.photoUrl} />
        <div className="min-w-0 flex-1">
          <Link to={`/utilisateurs/${p.auteur.id}`} className="relative z-10 block truncate text-sm font-semibold hover:text-brand-600">
            {p.auteur.nom}
          </Link>
          <time dateTime={p.creeLe} className="text-xs text-slate-500">
            {tempsRelatif(p.creeLe)}
          </time>
        </div>
        <TypeBadge type={p.type} />
      </header>

      <div className="space-y-1.5">
        {/* Le lien s'étend sur toute la carte (::before) ; les boutons restent cliquables grâce à z-10. */}
        <h2 className="text-base font-bold leading-snug text-ink">
          <Link to={`/publications/${p.id}`} className="before:absolute before:inset-0 before:content-[''] hover:text-brand-600">
            {p.titre}
          </Link>
        </h2>
        <p className="line-clamp-3 whitespace-pre-line text-sm text-slate-600">{p.description}</p>
      </div>

      <MetaChips publication={p} />

      <footer className="-mb-1 -ml-2 flex items-center gap-1 border-t border-slate-100 pt-1">
        <LikeButton publicationId={p.id} liked={p.likedByMe} count={p.likesCount} />
        <Link
          to={`/publications/${p.id}#commentaires`}
          aria-label={`${p.commentsCount} commentaire(s)`}
          className="relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-slate-600 transition hover:bg-brand-50"
        >
          <Icon name="comment" className="h-5 w-5" />
          {p.commentsCount}
        </Link>
        <ShareButton publicationId={p.id} titre={p.titre} />
      </footer>
    </article>
  );
}
