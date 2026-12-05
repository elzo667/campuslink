import { describe, expect, it } from 'vitest';
import { escapeLike, sanitizeText } from '../src/lib/sanitize.js';

describe('sanitizeText', () => {
  it('retire les balises HTML et scripts', () => {
    expect(sanitizeText('Bonjour <script>alert(1)</script>monde')).toBe('Bonjour alert(1)monde');
    expect(sanitizeText('<b>gras</b> et <img src=x onerror=alert(1)>texte')).toBe('gras et texte');
  });
  it('conserve les comparaisons et budgets (« <700$ »)', () => {
    expect(sanitizeText('budget <700$ et 3 < 5')).toBe('budget <700$ et 3 < 5');
  });
  it('retire les caractères de contrôle et normalise les espaces', () => {
    expect(sanitizeText('  a\u0000b \n\n\n\n c  ')).toBe('ab\n\n c');
  });
});

describe('escapeLike', () => {
  it('échappe %, _ et \\', () => {
    expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b');
  });
});
