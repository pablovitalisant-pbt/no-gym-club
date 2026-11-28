import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { mapAuthError } from '../lib/auth/errors';
import { MIN_PASSWORD_LENGTH, validateLogin, validateSignup } from '../lib/auth/validate';

const root = resolve(__dirname, '..');
const es = JSON.parse(readFileSync(resolve(root, 'messages/es.json'), 'utf-8'));
const en = JSON.parse(readFileSync(resolve(root, 'messages/en.json'), 'utf-8'));

describe('c8a — mapAuthError: codigos de Supabase a claves propias', () => {
  it.each([
    ['invalid_credentials', 'invalidCredentials'],
    ['email_not_confirmed', 'emailNotConfirmed'],
    ['user_already_exists', 'userExists'],
    ['email_exists', 'userExists'],
    ['weak_password', 'weakPassword'],
    ['over_email_send_rate_limit', 'rateLimit'],
    ['over_request_rate_limit', 'rateLimit'],
    ['email_address_invalid', 'invalidEmail'],
  ])('%s -> %s', (code, key) => {
    expect(mapAuthError({ code })).toBe(key);
  });

  it('429 sin codigo -> rateLimit', () => {
    expect(mapAuthError({ status: 429 })).toBe('rateLimit');
  });

  it('error de servidor desconocido -> generic (nunca el mensaje crudo)', () => {
    expect(mapAuthError({ status: 500, message: 'missing email or phone' })).toBe('generic');
    expect(mapAuthError({ code: 'algo_nuevo', status: 400 })).toBe('generic');
  });

  it('sin error de red (status 0 / undefined) -> network', () => {
    expect(mapAuthError({ status: 0, message: 'Failed to fetch' })).toBe('network');
    expect(mapAuthError(null)).toBe('network');
  });

  it('el mensaje en ingles de Supabase jamas se devuelve como texto visible', () => {
    const key = mapAuthError({ message: 'missing email or phone', status: 400 });
    expect(key).not.toContain('missing');
    expect(key).not.toContain(' ');
  });
});

describe('c8a — validateLogin', () => {
  it('email y contrasena vacios piden obligatorio', () => {
    expect(validateLogin('', '')).toEqual({ email: 'required', password: 'required' });
  });

  it('email sin formato -> invalidEmail; se recorta el espacio', () => {
    expect(validateLogin('ana@', 'secreta1')).toEqual({ email: 'invalidEmail' });
    expect(validateLogin('  ana@nogym.test  ', 'x')).toEqual({});
  });

  it('login no impone longitud minima (cuentas viejas)', () => {
    expect(validateLogin('ana@nogym.test', '123')).toEqual({});
  });
});

describe('c8a — validateSignup', () => {
  it('contrasena corta -> passwordShort con el minimo exportado', () => {
    expect(MIN_PASSWORD_LENGTH).toBeGreaterThanOrEqual(6);
    expect(validateSignup('ana@nogym.test', '123', '123')).toEqual({ password: 'passwordShort' });
    expect(validateSignup('ana@nogym.test', '123456', '123456')).toEqual({});
  });

  it('confirmacion distinta -> passwordMismatch', () => {
    expect(validateSignup('ana@nogym.test', 'secreta1', 'secreta2')).toEqual({
      confirmPassword: 'passwordMismatch',
    });
  });

  it('acumula errores de email y contrasena', () => {
    expect(validateSignup('', '1', '2')).toEqual({
      email: 'required',
      password: 'passwordShort',
      confirmPassword: 'passwordMismatch',
    });
  });
});

describe('c8a — mensajes simetricos es/en', () => {
  const ERRORS = [
    'invalidCredentials',
    'emailNotConfirmed',
    'userExists',
    'weakPassword',
    'rateLimit',
    'network',
    'generic',
    'invalidEmail',
    'passwordShort',
    'retry',
  ];

  it('las claves nuevas existen en ambos idiomas', () => {
    for (const key of ERRORS) {
      expect(es.auth.error[key], `falta es auth.error.${key}`).toBeTruthy();
      expect(en.auth.error[key], `falta en auth.error.${key}`).toBeTruthy();
    }
  });

  it('auth.error es simetrico entre idiomas', () => {
    expect(Object.keys(es.auth.error).sort()).toEqual(Object.keys(en.auth.error).sort());
  });

  it('sentence case, sin mayusculas totales ni emoji', () => {
    for (const dict of [es, en]) {
      for (const [key, value] of Object.entries(dict.auth.error) as [string, string][]) {
        expect(value, key).not.toBe(value.toUpperCase());
        expect(value, key).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      }
    }
  });

  it('el espanol no tiene textos en ingles', () => {
    for (const [key, value] of Object.entries(es.auth.error) as [string, string][]) {
      expect(value.toLowerCase(), key).not.toMatch(/\b(password|email|please|sorry)\b/);
    }
  });
});
