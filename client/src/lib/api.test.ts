import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorCode, getErrorMessage } from './api';

const axiosError = (status: number | null, data?: object) =>
  new AxiosError('x', 'ERR', undefined, undefined, status === null ? undefined : ({ status, data } as never));

describe('messages d’erreur', () => {
  it('lit le message du serveur', () => {
    expect(getErrorMessage(axiosError(400, { error: 'Titre trop court.' }))).toBe('Titre trop court.');
    expect(getErrorCode(axiosError(403, { code: 'EMAIL_NOT_VERIFIED' }))).toBe('EMAIL_NOT_VERIFIED');
  });
  it('gère une panne réseau et une erreur inconnue', () => {
    expect(getErrorMessage(axiosError(null))).toMatch(/joindre le serveur/);
    expect(getErrorMessage(new Error('boom'))).toMatch(/erreur est survenue/);
    expect(getErrorMessage(axiosError(500, {}))).toMatch(/erreur est survenue/);
  });
});
