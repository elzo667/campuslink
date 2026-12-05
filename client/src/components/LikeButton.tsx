import { useEffect, useState } from 'react';
import { useToggleLike } from '../api/publications';
import { getErrorMessage } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Icon } from './Icon';

// « J'aime » optimiste : l'interface réagit immédiatement et revient en arrière si le serveur refuse.
export function LikeButton({ publicationId, liked, count }: { publicationId: number; liked: boolean; count: number }) {
  const [state, setState] = useState({ liked, count });
  const [animate, setAnimate] = useState(false);
  const toast = useToast();
  const mutation = useToggleLike(publicationId);

  useEffect(() => setState({ liked, count }), [liked, count]);

  const onClick = () => {
    const before = state;
    const next = { liked: !before.liked, count: before.count + (before.liked ? -1 : 1) };
    setState(next);
    setAnimate(next.liked);
    mutation.mutate(undefined, {
      onSuccess: (r) => setState({ liked: r.liked, count: r.likesCount }),
      onError: (e) => {
        setState(before);
        toast.error(getErrorMessage(e));
      },
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={state.liked}
      aria-label={state.liked ? "Retirer mon j'aime" : "J'aime"}
      className={`relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition active:scale-95 ${
        state.liked ? 'text-coral' : 'text-slate-600 hover:bg-brand-50'
      }`}
    >
      <Icon name="heart" filled={state.liked} className={`h-5 w-5 ${animate ? 'animate-pop' : ''}`} onAnimationEnd={() => setAnimate(false)} />
      <span>{state.count}</span>
    </button>
  );
}
