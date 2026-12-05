import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../test/render';
import { PublicationForm } from './PublicationForm';

describe('<PublicationForm />', () => {
  it('affiche les champs spécifiques au type choisi et valide avant d’envoyer', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<PublicationForm submitLabel="Publier" busy={false} onSubmit={onSubmit} onCancel={() => {}} />);

    expect(screen.getByRole('button', { name: 'Publier' })).toBeDisabled(); // aucun type choisi
    await user.click(screen.getByLabelText(/Logement/));
    expect(screen.getByLabelText(/Loyer mensuel/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publier' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Le titre doit contenir au moins 3 caractères.')).toBeInTheDocument();
    expect(screen.getByText(/Loyer mensuel est obligatoire/)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Titre'), 'Chambre à louer');
    await user.type(screen.getByLabelText('Description'), 'Chambre meublée près du campus.');
    await user.type(screen.getByLabelText(/Loyer mensuel/), '650');
    await user.type(screen.getByLabelText(/Quartier/), 'Hull');
    await user.click(screen.getByRole('button', { name: 'Publier' }));
    expect(onSubmit).toHaveBeenCalledWith({
      type: 'logement',
      titre: 'Chambre à louer',
      description: 'Chambre meublée près du campus.',
      metadata: { prix: 650, localisation: 'Hull' },
    });
  });

  it('en modification, le type est verrouillé', () => {
    renderWithProviders(
      <PublicationForm
        initial={{ id: 1, auteurId: 1, type: 'question', titre: 'Un titre', description: 'Une description longue', metadata: {}, creeLe: '', auteur: { id: 1, nom: 'A', photoUrl: null }, likesCount: 0, commentsCount: 0, likedByMe: false }}
        submitLabel="Enregistrer"
        busy={false}
        onSubmit={() => {}}
        onCancel={() => {}}
      />,
    );
    expect(screen.getByLabelText(/Logement/)).toBeDisabled();
    expect(screen.getByText(/Le type ne peut pas être modifié/)).toBeInTheDocument();
  });
});
