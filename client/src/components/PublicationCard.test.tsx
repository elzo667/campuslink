import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import type { Publication } from '../types';
import { PublicationCard } from './PublicationCard';

const pub: Publication = {
  id: 7,
  auteurId: 2,
  type: 'logement',
  titre: 'Chambre près du campus',
  description: 'Chambre meublée, internet inclus.',
  metadata: { prix: 650, localisation: 'Hull' },
  creeLe: new Date().toISOString(),
  auteur: { id: 2, nom: 'Marc-André Tremblay', photoUrl: null },
  likesCount: 3,
  commentsCount: 2,
  likedByMe: true,
};

describe('<PublicationCard />', () => {
  it('affiche titre, auteur, type, métadonnées et compteurs', () => {
    renderWithProviders(<PublicationCard publication={pub} />);
    expect(screen.getByRole('link', { name: 'Chambre près du campus' })).toHaveAttribute('href', '/publications/7');
    expect(screen.getByRole('link', { name: 'Marc-André Tremblay' })).toHaveAttribute('href', '/utilisateurs/2');
    expect(screen.getByText('Logement')).toBeInTheDocument();
    expect(screen.getByText(/650.*\/ mois/)).toBeInTheDocument();
    expect(screen.getByText('Hull')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Retirer mon j'aime" })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('2 commentaire(s)')).toHaveAttribute('href', '/publications/7#commentaires');
  });
  it('propose « J’aime » quand la publication n’est pas aimée', () => {
    renderWithProviders(<PublicationCard publication={{ ...pub, likedByMe: false, likesCount: 0 }} />);
    expect(screen.getByRole('button', { name: "J'aime" })).toHaveAttribute('aria-pressed', 'false');
  });
});
