import { TYPE_META } from '../lib/publicationTypes';
import type { PublicationType } from '../types';

export function TypeBadge({ type }: { type: PublicationType }) {
  const m = TYPE_META[type];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${m.badge}`}>
      <span aria-hidden="true">{m.emoji}</span>
      {m.label}
    </span>
  );
}
