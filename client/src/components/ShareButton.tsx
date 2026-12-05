import { useToast } from '../context/ToastContext';
import { Icon } from './Icon';

// Partage : feuille de partage native sur mobile, sinon copie du lien dans le presse-papiers.
export function ShareButton({ publicationId, titre, label = false }: { publicationId: number; titre: string; label?: boolean }) {
  const toast = useToast();

  const onClick = async () => {
    const url = `${window.location.origin}/publications/${publicationId}`;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: titre, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success('Lien copié dans le presse-papiers.');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // partage annulé par l'utilisateur
      toast.error(`Impossible de copier le lien. Adresse : ${url}`);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void onClick()}
      aria-label="Partager cette publication"
      className="relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-slate-600 transition hover:bg-brand-50 active:scale-95"
    >
      <Icon name="share" className="h-5 w-5" />
      {label && <span>Partager</span>}
    </button>
  );
}
