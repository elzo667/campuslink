import { describe, expect, it } from 'vitest';
import { formatDateIso, formatPrix, initiales, pluriel, tempsRelatif } from './format';

describe('format', () => {
  const now = new Date('2026-11-26T12:00:00Z');
  it('tempsRelatif', () => {
    expect(tempsRelatif('2026-11-26T11:59:40Z', now)).toBe("à l'instant");
    expect(tempsRelatif('2026-11-26T11:30:00Z', now)).toBe('il y a 30 min');
    expect(tempsRelatif('2026-11-26T07:00:00Z', now)).toBe('il y a 5 h');
    expect(tempsRelatif('2026-11-25T11:00:00Z', now)).toBe('hier');
    expect(tempsRelatif('2026-11-22T12:00:00Z', now)).toBe('il y a 4 j');
  });
  it('formatPrix et dates', () => {
    expect(formatPrix(650)).toMatch(/^650\s\$$/);
    expect(formatDateIso('2026-12-03')).toContain('2026');
    expect(formatDateIso('pas une date')).toBe('pas une date');
  });
  it('initiales et pluriel', () => {
    expect(initiales('Aminata Diallo')).toBe('AD');
    expect(initiales('Marc-André Tremblay')).toBe('MT');
    expect(initiales('  ')).toBe('?');
    expect(pluriel(1, 'commentaire', 'commentaires')).toBe('1 commentaire');
    expect(pluriel(0, 'commentaire', 'commentaires')).toBe('0 commentaire');
    expect(pluriel(3, 'commentaire', 'commentaires')).toBe('3 commentaires');
  });
});
