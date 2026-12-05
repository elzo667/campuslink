import { describe, expect, it } from 'vitest';
import { buildMetadata, metadataChips, metadataToForm, validatePublication } from './publicationTypes';

describe('publicationTypes', () => {
  it('buildMetadata convertit les nombres et retire les champs vides', () => {
    expect(buildMetadata('logement', { prix: '650,50', localisation: ' Hull ', disponibleLe: '' })).toEqual({ prix: 650.5, localisation: 'Hull' });
    expect(buildMetadata('question', { prix: '12' })).toEqual({});
  });
  it('metadataToForm est l’inverse de buildMetadata', () => {
    const m = { prix: 650, localisation: 'Hull' };
    expect(buildMetadata('logement', metadataToForm('logement', m))).toEqual(m);
  });
  it('validatePublication signale les champs obligatoires selon le type', () => {
    const e = validatePublication('logement', 'ab', 'court', {});
    expect(Object.keys(e).sort()).toEqual(['description', 'localisation', 'prix', 'titre']);
    expect(validatePublication('question', 'Un titre', 'Une description assez longue', {})).toEqual({});
    expect(validatePublication(null, 'Un titre', 'Une description assez longue', {}).type).toBeDefined();
    expect(validatePublication('produit', 'Un titre', 'Une description assez longue', { prix: '-3' }).prix).toBeDefined();
  });
  it('metadataChips formate prix, lieu et date', () => {
    const chips = metadataChips('logement', { prix: 650, localisation: 'Hull', disponibleLe: '2026-12-03' });
    expect(chips.map((c) => c.icon)).toEqual(['tag', 'calendar', 'pin']);
    expect(chips[0]?.label).toMatch(/650.*\/ mois/);
    expect(metadataChips('service', { prix: 20, unite: 'heure' })[0]?.label).toMatch(/20.*\/ heure/);
    expect(metadataChips('question', {})).toEqual([]);
  });
});
