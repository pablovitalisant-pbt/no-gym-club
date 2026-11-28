import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const root = resolve(__dirname, '..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf-8');
const CLIENT = 'app/[locale]/(app)/settings/settings-client.tsx';
const PAGE = 'app/[locale]/(app)/settings/page.tsx';
const settings = (lang: 'es' | 'en'): Record<string, string> =>
  JSON.parse(read(`messages/${lang}.json`)).settings;

const client = () => read(CLIENT);
const page = () => read(PAGE);

// Clases de paleta por defecto / colores en duro prohibidos por DESIGN.md
const FORBIDDEN_COLOR =
  /(?:bg|text|border|from|to|via)-\[#|(?:bg|text|border)-(?:white|black|red|green|blue|yellow|amber|orange|gray|slate|zinc|neutral|stone)-\d|\btext-(?:white|black)\b/;

describe('c7a — Configuración: secciones y jerarquía', () => {
  it('h1 y títulos en sentence case (cero uppercase)', () => {
    for (const src of [client(), page()]) expect(src).not.toMatch(/uppercase/);
  });

  it('cuatro secciones traducidas con divulgación progresiva', () => {
    const src = client();
    for (const k of ['sectionAccount', 'sectionPreferences', 'sectionPrivacy', 'sectionSession']) {
      expect(src).toContain(`t('${k}')`);
    }
    expect((src.match(/<Section\b/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(src).toContain('<details');
    expect(src).toMatch(/<summary[^>]*min-h-\[48px\]/);
  });

  it('un solo CTA primario: guardar nombre', () => {
    const src = client();
    const primary = src.match(/<Button(?![^>]*variant=)/g) ?? [];
    expect(primary).toHaveLength(1);
    expect(src).toMatch(/handleSaveName/);
  });

  it('correo en Cuenta, cerrar sesión en Sesión y como secundario', () => {
    const src = client();
    const account = src.indexOf("t('sectionAccount')");
    const prefs = src.indexOf("t('sectionPreferences')");
    const session = src.indexOf("t('sectionSession')");
    expect(account).toBeGreaterThan(-1);
    expect(prefs).toBeGreaterThan(account);
    expect(session).toBeGreaterThan(prefs);
    const email = src.indexOf("t('emailLabel')");
    const signOut = src.indexOf("t('signOut')");
    expect(email).toBeGreaterThan(account);
    expect(email).toBeLessThan(prefs);
    expect(signOut).toBeGreaterThan(session);
    expect(src).toMatch(/variant="ghost"[\s\S]{0,120}signOutAction/);
  });
});

describe('c7a — tokens, color y accesibilidad', () => {
  it('sin colores en duro ni clases de la paleta por defecto', () => {
    for (const src of [client(), page()]) expect(src).not.toMatch(FORBIDDEN_COLOR);
  });

  it('sin tokens transitorios en esta pantalla', () => {
    for (const src of [client(), page()]) {
      expect(src).not.toMatch(/\b(?:positive|negative-soft|caution|info|cardio|finisher|scrim)\b/);
    }
  });

  it('usa success/error y un solo radio (rounded)', () => {
    expect(client()).toContain('text-success');
    expect(client()).toContain('text-error');
    expect(client()).toMatch(/<details[^>]*rounded/);
    expect(client()).toMatch(/rounded[^"']*border-input|border-input[^"']*rounded/);
  });

  it('sin etiquetas accesibles literales', () => {
    expect(client()).not.toMatch(/aria-label="/);
  });
});

describe('c7a — estados con acción', () => {
  it('error de nombre y de avatar junto al control', () => {
    const src = client();
    expect(src).toContain("nameState === 'error'");
    expect(src).toContain("avatarState === 'error'");
    expect(src).toContain("t('nameError')");
    expect(src).toContain("t('imageError')");
  });

  it('sin sesión: estado traducido con acción, sin inglés crudo', () => {
    const src = page();
    expect(src).not.toContain('Unauthorized');
    expect(src).toContain("t('unauthorizedTitle')");
    expect(src).toContain("t('unauthorizedBody')");
    expect(src).toContain("t('signIn')");
    expect(src).toContain('/login');
  });
});

describe('c7a — i18n simétrico', () => {
  it('claves nuevas en es y en, sin claves muertas', () => {
    const es = settings('es');
    const en = settings('en');
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const k of [
      'sectionAccount',
      'sectionPreferences',
      'sectionPrivacy',
      'sectionSession',
      'unauthorizedTitle',
      'unauthorizedBody',
      'signIn',
      'signOutHint',
      'themeLabel',
      'emailLabel',
    ]) {
      expect(typeof es[k]).toBe('string');
      expect(typeof en[k]).toBe('string');
      expect(es[k].trim().length).toBeGreaterThan(0);
    }
    expect(es.sectionAccount).toBe('Cuenta');
    expect(es.sectionSession).toBe('Sesión');
    for (const gone of [
      'profileSection',
      'accountSection',
      'communitySection',
      'appearanceSection',
    ]) {
      expect(es[gone]).toBeUndefined();
      expect(en[gone]).toBeUndefined();
    }
  });
});
