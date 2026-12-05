import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useUnreadCount } from '../api/messages';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { Logo } from './Logo';

interface Item {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
  badge?: number;
}

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-coral px-1 text-[11px] font-bold leading-none text-white">
      {n > 9 ? '9+' : n}
    </span>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const unread = useUnreadCount().data ?? 0;

  // Retour en haut de page à chaque navigation (sauf ancre #commentaires).
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [pathname]);

  const items: Item[] = [
    { to: '/', label: 'Accueil', icon: 'home', end: true },
    { to: '/assistant', label: 'Assistant', icon: 'sparkles' },
    { to: '/messages', label: 'Messages', icon: 'message', badge: unread },
    { to: '/profil', label: 'Profil', icon: 'user' },
  ];

  const desktopLink = ({ isActive }: { isActive: boolean }) =>
    `relative inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate2 hover:bg-brand-50/70'
    }`;

  return (
    <div className="min-h-dvh">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-lg">
        Aller au contenu
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 md:h-16">
          <Logo />
          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {items.slice(0, 3).map((it) => (
              <NavLink key={it.to} to={it.to} end={it.end} className={desktopLink}>
                <span className="relative">
                  <Icon name={it.icon} className="h-5 w-5" />
                  <Badge n={it.badge ?? 0} />
                </span>
                {it.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/publier" className="btn-primary hidden md:inline-flex">
              <Icon name="plus" className="h-4 w-4" />
              Publier
            </Link>
            {user && (
              <>
                <Link to="/profil" aria-label="Mon profil" className="hidden rounded-full md:block">
                  <Avatar nom={user.nom} photoUrl={user.photoUrl} size="sm" />
                </Link>
                <button type="button" onClick={() => void logout()} aria-label="Se déconnecter" className="btn-ghost hidden !px-2.5 md:inline-flex">
                  <Icon name="logout" />
                </button>
                {/* Mobile : avatar compact qui mène au profil. */}
                <Link to="/profil" aria-label="Mon profil" className="rounded-full md:hidden">
                  <Avatar nom={user.nom} photoUrl={user.photoUrl} size="sm" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="contenu" className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:pb-12 md:pt-8">
        <Outlet />
      </main>

      {/* Barre d'onglets mobile (mobile first) ; masquée dès md. */}
      <nav aria-label="Navigation mobile" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center">
          {[items[0], items[1]].map((it) => it && <TabItem key={it.to} item={it} />)}
          <li className="flex justify-center">
            <Link
              to="/publier"
              aria-label="Publier"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg ring-4 ring-white transition active:scale-95"
            >
              <Icon name="plus" className="h-7 w-7" />
            </Link>
          </li>
          {[items[2], items[3]].map((it) => it && <TabItem key={it.to} item={it} />)}
        </ul>
      </nav>
    </div>
  );
}

function TabItem({ item }: { item: Item }) {
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          `flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${isActive ? 'text-brand-600' : 'text-slate-500'}`
        }
      >
        <span className="relative">
          <Icon name={item.icon} className="h-6 w-6" />
          <Badge n={item.badge ?? 0} />
        </span>
        {item.label}
      </NavLink>
    </li>
  );
}
