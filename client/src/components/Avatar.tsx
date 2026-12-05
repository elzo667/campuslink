import { useState } from 'react';
import { initiales } from '../lib/format';

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-20 w-20 text-2xl' } as const;

export function Avatar({ nom, photoUrl, size = 'md' }: { nom: string; photoUrl?: string | null; size?: keyof typeof SIZES }) {
  const [broken, setBroken] = useState(false);
  const cls = `${SIZES[size]} shrink-0 rounded-full`;
  if (photoUrl && !broken) {
    return <img src={photoUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`${cls} bg-brand-100 object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${cls} inline-flex items-center justify-center bg-brand-100 font-bold text-brand-700`}>
      {initiales(nom)}
    </span>
  );
}
