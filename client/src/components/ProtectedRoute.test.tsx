import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute';

const auth = vi.hoisted(() => ({ value: { user: null as null | { id: number }, isLoading: false } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }));

const tree = (
  <Routes>
    <Route element={<PublicOnlyRoute />}>
      <Route path="/connexion" element={<p>page connexion</p>} />
    </Route>
    <Route element={<ProtectedRoute />}>
      <Route path="/" element={<p>page privée</p>} />
    </Route>
  </Routes>
);

describe('routes protégées', () => {
  it('redirige un visiteur vers la connexion', () => {
    auth.value = { user: null, isLoading: false };
    renderWithProviders(tree, '/');
    expect(screen.getByText('page connexion')).toBeInTheDocument();
  });
  it('laisse passer un étudiant connecté et le renvoie hors de la connexion', () => {
    auth.value = { user: { id: 1 }, isLoading: false };
    renderWithProviders(tree, '/');
    expect(screen.getByText('page privée')).toBeInTheDocument();
  });
  it('renvoie un étudiant connecté vers l’accueil depuis /connexion', () => {
    auth.value = { user: { id: 1 }, isLoading: false };
    renderWithProviders(tree, '/connexion');
    expect(screen.getByText('page privée')).toBeInTheDocument();
  });
  it('affiche un indicateur pendant la vérification de la session', () => {
    auth.value = { user: null, isLoading: true };
    renderWithProviders(tree, '/');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
