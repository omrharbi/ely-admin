import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { errorMessage } from './api-error';

const http = (status: number, error: unknown, headers?: Record<string, string>) =>
  new HttpErrorResponse({ status, error, headers: new HttpHeaders(headers) });

describe('errorMessage', () => {
  it('translates known backend codes', () => {
    expect(errorMessage(http(401, { code: 'INVALID_CREDENTIALS', message: 'x' }))).toBe(
      'E-mail ou mot de passe incorrect.',
    );
  });

  it('gives the wait time on 429', () => {
    expect(errorMessage(http(429, { code: 'TOO_MANY_ATTEMPTS' }, { 'Retry-After': '600' }))).toBe(
      'Trop de tentatives. Réessayez dans 10 min.',
    );
  });

  it('says the server is unreachable on status 0', () => {
    expect(errorMessage(http(0, null))).toContain('Serveur injoignable');
  });

  it('falls back to the backend message, then a generic one', () => {
    expect(errorMessage(http(422, { code: 'OTHER', message: 'Stock insuffisant' }))).toBe(
      'Stock insuffisant',
    );
    expect(errorMessage(http(500, null))).toContain('Réessayez');
    expect(errorMessage(new Error('boom'))).toContain('inattendue');
  });
});
